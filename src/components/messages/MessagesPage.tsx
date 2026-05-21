import React, { useEffect, useState, useRef } from 'react';
import { Send, MessageSquare, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { Profile, Message, FollowRequest } from '../../types';

export default function MessagesPage() {
  const { user, profile } = useAuth();
  const isDoctor = profile?.role === 'doctor';

  const [contacts, setContacts] = useState<Profile[]>([]);
  const [selectedContact, setSelectedContact] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  async function loadContacts() {
    if (!user || !profile) return;
    const userIsDoctor = profile.role === 'doctor';

    const { data, error } = await supabase
      .from('follow_requests')
      .select(userIsDoctor ? '*, patient:patient_id(*)' : '*, doctor:doctor_id(*)')
      .eq(userIsDoctor ? 'doctor_id' : 'patient_id', user.id)
      .eq('status', 'accepted');

    if (error) {
      console.error('Error loading contacts:', error);
      setContacts([]);
      setLoading(false);
      return;
    }

    const mapped = (data ?? []).map((r: FollowRequest & { patient?: Profile; doctor?: Profile }) =>
      userIsDoctor ? r.patient : r.doctor
    ).filter(Boolean) as Profile[];

    setContacts(mapped);
    setLoading(false);
  }

  async function loadMessages(contactId: string) {
    if (!user) return;
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`and(sender_id.eq.${user.id},receiver_id.eq.${contactId}),and(sender_id.eq.${contactId},receiver_id.eq.${user.id})`)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error loading messages:', error);
      return;
    }

    setMessages(data ?? []);

    // Mark received messages as read
    await supabase
      .from('messages')
      .update({ read: true })
      .eq('receiver_id', user.id)
      .eq('sender_id', contactId)
      .eq('read', false);
  }

  useEffect(() => { loadContacts(); }, [user, profile]);

  useEffect(() => {
    if (!selectedContact || !user) return;
    loadMessages(selectedContact.id);

    // Real-time subscription - listen for new messages in this conversation
    const channel = supabase
      .channel(`messages-${user.id}-${selectedContact.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
      }, (payload) => {
        const newMsg = payload.new as Message;
        // Only reload if message is part of current conversation
        if (
          (newMsg.sender_id === user.id && newMsg.receiver_id === selectedContact.id) ||
          (newMsg.sender_id === selectedContact.id && newMsg.receiver_id === user.id)
        ) {
          loadMessages(selectedContact.id);
        }
      })
      .subscribe();

    // Polling fallback - refresh messages every 3 seconds
    const pollInterval = setInterval(() => {
      loadMessages(selectedContact.id);
    }, 3000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [selectedContact, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!newMessage.trim() || !selectedContact || !user) return;
    setSending(true);

    const { error } = await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: selectedContact.id,
      content: newMessage.trim(),
    });

    if (!error) {
      setNewMessage('');
      await loadMessages(selectedContact.id);
    }
    setSending(false);
  }

  const filteredContacts = contacts.filter(c =>
    `${c.first_name} ${c.last_name}`.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-sky-300 border-t-sky-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
        <p className="text-gray-500 mt-1">
          {isDoctor ? 'Chat with your connected patients' : 'Chat with your connected doctors'}
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden" style={{ height: '600px' }}>
        <div className="flex h-full">
          {/* Contacts Sidebar */}
          <div className="w-72 border-r border-gray-100 flex flex-col flex-shrink-0">
            <div className="p-4 border-b border-gray-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search contacts..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {filteredContacts.length === 0 ? (
                <div className="text-center py-8 px-4">
                  <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-400">
                    {contacts.length === 0
                      ? `No connected ${isDoctor ? 'patients' : 'doctors'} yet`
                      : 'No matches'}
                  </p>
                </div>
              ) : (
                filteredContacts.map(contact => {
                  const isSelected = selectedContact?.id === contact.id;
                  return (
                    <button
                      key={contact.id}
                      onClick={() => setSelectedContact(contact)}
                      className={`w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 ${
                        isSelected ? 'bg-sky-50 border-l-2 border-l-sky-500' : ''
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 ${
                        isDoctor ? 'bg-sky-400' : 'bg-teal-500'
                      }`}>
                        {contact.first_name?.[0]?.toUpperCase()}{contact.last_name?.[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className={`text-sm font-medium truncate ${isSelected ? 'text-sky-700' : 'text-gray-900'}`}>
                          {!isDoctor ? 'Dr. ' : ''}{contact.first_name} {contact.last_name}
                        </p>
                        {!isDoctor && contact.specialization && (
                          <p className="text-xs text-gray-400 truncate">{contact.specialization}</p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Chat Window */}
          <div className="flex-1 flex flex-col">
            {!selectedContact ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="font-medium text-gray-500">Select a contact to start messaging</p>
                  <p className="text-sm text-gray-400 mt-1">Messaging is available for connected users only</p>
                </div>
              </div>
            ) : (
              <>
                {/* Chat Header */}
                <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 bg-white">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-sm ${
                    isDoctor ? 'bg-sky-400' : 'bg-teal-500'
                  }`}>
                    {selectedContact.first_name?.[0]?.toUpperCase()}{selectedContact.last_name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">
                      {!isDoctor ? 'Dr. ' : ''}{selectedContact.first_name} {selectedContact.last_name}
                    </p>
                    {!isDoctor && selectedContact.specialization && (
                      <p className="text-xs text-gray-400">{selectedContact.specialization}</p>
                    )}
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-gray-50">
                  {messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                        <p className="text-sm text-gray-400">No messages yet. Say hello!</p>
                      </div>
                    </div>
                  ) : (
                    messages.map(msg => {
                      const isOwn = msg.sender_id === user!.id;
                      return (
                        <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm ${
                            isOwn
                              ? 'bg-gradient-to-r from-sky-500 to-teal-500 text-white rounded-br-sm'
                              : 'bg-white text-gray-900 border border-gray-100 shadow-sm rounded-bl-sm'
                          }`}>
                            <p>{msg.content}</p>
                            <p className={`text-xs mt-1 ${isOwn ? 'text-sky-100' : 'text-gray-400'}`}>
                              {new Date(msg.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <form onSubmit={sendMessage} className="flex items-center gap-3 px-5 py-4 border-t border-gray-100 bg-white">
                  <input
                    type="text"
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim() || sending}
                    className="w-10 h-10 rounded-xl bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
