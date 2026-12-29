import { useEffect, useState, useRef } from 'react';
import { FiSearch, FiMoreVertical, FiImage, FiSmile, FiSend, FiMapPin, FiMic, FiPhone, FiVideo, FiMessageSquare, FiCheckCircle, FiAlertCircle, FiSquare } from 'react-icons/fi';
import { BsCheck2All } from 'react-icons/bs';
import { FaStar } from 'react-icons/fa';
import { TbBuildingSkyscraper } from 'react-icons/tb';
import Layout from '../components/Layout';
import { apiRequest } from '../lib/api';
import { useAuth } from '../lib/authStore';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}

function AvatarCircle({ src, name = '', size = 40, className = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        className={className}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span
      className={className}
      aria-label={name || 'User'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: '50%',
        background: '#dbeafe',
        color: '#1e3a8a',
        fontWeight: 700,
        fontSize: Math.max(11, Math.round(size * 0.36)),
        flexShrink: 0,
      }}
    >
      {getInitials(name)}
    </span>
  );
}

function formatChatTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function formatDayDivider(dateStr) {
  if (!dateStr) return 'Today';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Today';
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  return d.toLocaleDateString([], { weekday: 'short', month: 'long', day: 'numeric' });
}

/* Figma: "MacBook Pro 14 - 16" (user) / "MacBook Pro 14 - 45" (host) — Inbox */
export default function Inbox({ role = 'user' }) {
  const [active, setActive] = useState(0);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingConv, setLoadingConv] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState('');
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  // Presence state
  const [presence, setPresence] = useState({ online: false, lastSeenAt: null });

  // Moderation state
  const [blocking, setBlocking] = useState(false);
  const [modNotice, setModNotice] = useState('');

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [uploadingVoice, setUploadingVoice] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordIntervalRef = useRef(null);

  // Audio/Video Calls state
  const [activeCall, setActiveCall] = useState(null);
  const [callMedia, setCallMedia] = useState({ audioMuted: false, speakerOn: false, videoEnabled: true });
  const [callHistory, setCallHistory] = useState([]);
  const [showCallHistory, setShowCallHistory] = useState(false);
  const [callNotice, setCallNotice] = useState('');

  // Message reaction state
  const [reactingMsgId, setReactingMsgId] = useState(null);

  const { user: authUser } = useAuth();
  const currentUser = authUser || {};
  const myUserId = currentUser._id || currentUser.id;

  // Check active call on mount/reconnect
  useEffect(() => {
    if (!myUserId) return;
    apiRequest('/calls/active')
      .then((res) => {
        const call = res?.data?.call || res?.data;
        if (call && (call._id || call.id)) setActiveCall(call);
      })
      .catch(() => {});
  }, [myUserId]);

  const loadCallHistory = () => {
    apiRequest('/calls/history?page=1&limit=20')
      .then((res) => {
        const list = res?.data?.calls || res?.data || [];
        setCallHistory(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
  };

  const handleStartCall = async (type) => {
    if (!activeConvId) return;
    setCallNotice('');
    try {
      const res = await apiRequest('/calls', {
        method: 'POST',
        body: { conversationId: activeConvId, type },
      });
      const call = res?.data?.call || res?.data;
      if (call) {
        setActiveCall(call);
        setCallMedia({ audioMuted: false, speakerOn: false, videoEnabled: type === 'video' });
      }
    } catch (err) {
      setCallNotice(err?.message || 'Could not start call.');
    }
  };

  const handleCallAction = async (action) => {
    const cId = activeCall?._id || activeCall?.id;
    if (!cId) return;
    try {
      const res = await apiRequest(`/calls/${cId}/${action}`, { method: 'POST' });
      if (['end', 'reject', 'cancel'].includes(action)) {
        setActiveCall(null);
        loadCallHistory();
      } else {
        setActiveCall(res?.data?.call || res?.data || activeCall);
      }
    } catch (err) {
      setCallNotice(err?.message || `Call ${action} failed.`);
    }
  };

  const handleToggleCallMedia = async (patch) => {
    const cId = activeCall?._id || activeCall?.id;
    const next = { ...callMedia, ...patch };
    setCallMedia(next);
    if (!cId) return;
    try {
      await apiRequest(`/calls/${cId}/media`, { method: 'PATCH', body: next });
    } catch (err) {
      setCallNotice(err?.message || 'Failed to update call media.');
    }
  };

  const handleRefreshCallToken = async () => {
    const cId = activeCall?._id || activeCall?.id;
    if (!cId) return;
    try {
      await apiRequest(`/calls/${cId}/token`, { method: 'POST' });
      const details = await apiRequest(`/calls/${cId}`);
      if (details?.data) setActiveCall(details.data.call || details.data);
      setCallNotice('Call media token refreshed.');
    } catch (err) {
      setCallNotice(err?.message || 'Failed to refresh media token.');
    }
  };

  const handleReactMessage = async (messageId, emoji) => {
    if (!activeConvId || !messageId) return;
    setReactingMsgId(null);
    try {
      const res = await apiRequest(`/messages/conversations/${activeConvId}/messages/${messageId}/reaction`, {
        method: 'PUT',
        body: { emoji },
      });
      const updated = res?.data;
      if (updated) {
        setMessages((prev) =>
          prev.map((m) => ((m._id || m.id) === messageId ? { ...m, reactions: updated.reactions || m.reactions } : m))
        );
      }
    } catch {
      // ignore reaction error
    }
  };

  // Auto-scroll only the message list container (not the whole page)
  const scrollToBottom = () => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load conversations list
  const loadConversations = () => {
    let activeEffect = true;
    setLoadingConv(true);
    apiRequest('/messages/conversations')
      .then((res) => {
        if (!activeEffect) return;
        const list = res?.data || [];
        if (Array.isArray(list) && list.length > 0) {
          setConversations(list);
        } else {
          setConversations([]);
        }
      })
      .catch((err) => {
        console.warn('Could not load live conversations from server:', err.message);
      })
      .finally(() => {
        if (activeEffect) setLoadingConv(false);
      });

    return () => {
      activeEffect = false;
    };
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const activeConv = conversations[active];
  const activeConvId = activeConv?._id || activeConv?.id;
  const otherParticipantId = activeConv?.otherParticipant?._id;

  // Fetch real-time presence (GET /messages/presence/:userId)
  useEffect(() => {
    if (!otherParticipantId) {
      setPresence({ online: false, lastSeenAt: null });
      return;
    }

    const fetchPresence = () => {
      apiRequest(`/messages/presence/${otherParticipantId}`)
        .then((res) => {
          if (res?.data) {
            setPresence({
              online: !!res.data.online,
              lastSeenAt: res.data.lastSeenAt || null,
            });
          }
        })
        .catch(() => {});
    };

    fetchPresence();
    const interval = setInterval(fetchPresence, 15000);
    return () => clearInterval(interval);
  }, [otherParticipantId]);

  // Moderation status
  const isBlockedByMe = (activeConv?.blockedBy || []).some((id) => String(id) === String(myUserId));
  const isBlockedAny = (activeConv?.blockedBy || []).length > 0;

  const handleBlockUser = async () => {
    if (!activeConvId) return;
    if (!window.confirm(`Are you sure you want to block this user? You will no longer receive messages in this conversation.`)) return;

    setBlocking(true);
    setModNotice('');
    try {
      await apiRequest(`/messages/conversations/${activeConvId}/block`, { method: 'POST' });
      setConversations((prev) =>
        prev.map((c) =>
          (c._id || c.id) === activeConvId
            ? { ...c, blockedBy: [...(c.blockedBy || []), myUserId] }
            : c
        )
      );
      setModNotice('User has been blocked.');
      setTimeout(() => setModNotice(''), 4000);
    } catch (err) {
      alert(err?.message || 'Failed to block conversation.');
    } finally {
      setBlocking(false);
    }
  };

  const handleUnblockUser = async () => {
    if (!activeConvId) return;
    setBlocking(true);
    setModNotice('');
    try {
      await apiRequest(`/messages/conversations/${activeConvId}/unblock`, { method: 'POST' });
      setConversations((prev) =>
        prev.map((c) =>
          (c._id || c.id) === activeConvId
            ? { ...c, blockedBy: (c.blockedBy || []).filter((id) => String(id) !== String(myUserId)) }
            : c
        )
      );
      setModNotice('User has been unblocked.');
      setTimeout(() => setModNotice(''), 4000);
    } catch (err) {
      alert(err?.message || 'Failed to unblock conversation.');
    } finally {
      setBlocking(false);
    }
  };

  // Voice message recording (POST /messages/voice-upload)
  const startRecording = async () => {
    if (recording || isBlockedAny) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType: mime });

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.start(100);
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setRecordSeconds(0);

      recordIntervalRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      console.warn('Microphone access denied:', err.message);
      alert('Microphone access is required to record voice messages.');
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stream?.getTracks().forEach((t) => t.stop());
      mediaRecorderRef.current.stop();
    }
    if (recordIntervalRef.current) clearInterval(recordIntervalRef.current);
    audioChunksRef.current = [];
    setRecording(false);
    setRecordSeconds(0);
  };

  const sendVoiceRecording = async () => {
    if (!mediaRecorderRef.current || !activeConvId) return;

    setUploadingVoice(true);
    const duration = recordSeconds || 1;

    mediaRecorderRef.current.onstop = async () => {
      try {
        const mime = mediaRecorderRef.current.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: mime });
        const ext = mime.includes('mp4') ? 'm4a' : 'webm';
        const file = new File([audioBlob], `voice-msg-${Date.now()}.${ext}`, { type: mime });

        const formData = new FormData();
        formData.append('voice', file);

        // Upload to POST /messages/voice-upload
        const uploadRes = await apiRequest('/messages/voice-upload', {
          method: 'POST',
          body: formData,
        });

        const fileUrl = uploadRes?.data?.url;
        if (!fileUrl) throw new Error('Voice upload did not return URL');

        // Send voice message
        const msgRes = await apiRequest(`/messages/conversations/${activeConvId}/messages`, {
          method: 'POST',
          body: {
            text: 'Voice message',
            voiceUrl: fileUrl,
          },
        });

        if (msgRes?.data) {
          setMessages((prev) => [...prev, msgRes.data]);
        }
      } catch (err) {
        console.warn('Voice send failed:', err.message);
        alert(err?.message || 'Failed to send voice message.');
      } finally {
        setUploadingVoice(false);
        setRecording(false);
        setRecordSeconds(0);
        if (recordIntervalRef.current) clearInterval(recordIntervalRef.current);
      }
    };

    mediaRecorderRef.current.stream?.getTracks().forEach((t) => t.stop());
    mediaRecorderRef.current.stop();
  };

  // Load messages for currently selected conversation and mark as read
  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    let activeEffect = true;
    setLoadingMsgs(true);
    apiRequest(`/messages/conversations/${activeConvId}/messages`)
      .then((res) => {
        if (!activeEffect) return;
        const msgList = res?.data || [];
        setMessages(Array.isArray(msgList) ? msgList : []);

        // Mark conversation as read on the backend
        apiRequest(`/messages/conversations/${activeConvId}/read`, { method: 'PATCH' })
          .then(() => {
            setConversations((prev) =>
              prev.map((c) =>
                (c._id || c.id) === activeConvId ? { ...c, unreadCount: 0 } : c
              )
            );
          })
          .catch(() => {});
      })
      .catch((err) => {
        console.warn('Could not load messages from server:', err.message);
        setMessages([]);
      })
      .finally(() => {
        if (activeEffect) setLoadingMsgs(false);
      });

    return () => {
      activeEffect = false;
    };
  }, [activeConvId]);

  const send = async () => {
    if (!text.trim() || sending || !activeConvId) return;
    const currentText = text.trim();
    setText('');
    setSending(true);

    const tempId = `temp-${Date.now()}`;
    const optimisticMsg = {
      _id: tempId,
      conversation: activeConvId,
      sender: myUserId,
      type: 'text',
      text: currentText,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await apiRequest(`/messages/conversations/${activeConvId}/messages`, {
        method: 'POST',
        body: { text: currentText },
      });

      if (res?.data) {
        setMessages((prev) => prev.map((m) => (m._id === tempId ? res.data : m)));
      }

      setConversations((prev) =>
        prev.map((c) =>
          (c._id || c.id) === activeConvId
            ? {
                ...c,
                lastMessage: res?.data || optimisticMsg,
                lastMessageAt: new Date().toISOString(),
              }
            : c,
        ),
      );
    } catch (err) {
      console.warn('Failed to send live message to server:', err.message);
    } finally {
      setSending(false);
    }
  };

  const filteredConversations = conversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const other = c.otherParticipant || {};
    const name = `${other.firstName || ''} ${other.lastName || ''}`.toLowerCase();
    const vehicleName = `${c.vehicle?.year || ''} ${c.vehicle?.make || ''} ${c.vehicle?.model || ''}`.toLowerCase();
    const lastTxt = (c.lastMessage?.text || (c.lastMessage?.voiceUrl ? 'voice message' : '')).toLowerCase();
    return name.includes(q) || vehicleName.includes(q) || lastTxt.includes(q);
  });

  const activeOther = activeConv?.otherParticipant || null;
  const activeOtherName = activeOther
    ? `${activeOther.firstName || ''} ${activeOther.lastName || ''}`.trim() || 'Participant'
    : '';
  const activeAvatar = activeOther?.profilePhotoUrl || '';
  const activeVehicle = activeConv?.vehicle || null;
  const vehicleTitle = activeVehicle
    ? `${activeVehicle.year || ''} ${activeVehicle.make || ''} ${activeVehicle.model || ''}`.trim()
    : '';
  const vehicleRating = activeVehicle?.rating ?? activeVehicle?.averageRating ?? null;
  const vehiclePhotos = Array.isArray(activeVehicle?.photos)
    ? activeVehicle.photos.filter((p) => p?.url)
    : [];

  return (
    <Layout role={role}>
      <div className="container inbox">
        <aside className="inbox__list">
          <h1>{role === 'user' ? 'Messages' : 'Inbox'}</h1>
          <label className="inbox__search">
            <FiSearch size={20} />
            <input
              placeholder="Search conversations"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </label>

          <div className="inbox__chats">
          {loadingConv ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '8px 0' }} aria-label="Loading conversations">
              {[0, 1, 2, 3, 4].map((k) => (
                <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0' }}>
                  <span className="skeleton skeleton--circle" style={{ width: 50, height: 50, flexShrink: 0 }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <span className="skeleton skeleton--text" style={{ width: '58%' }} />
                    <span className="skeleton skeleton--text" style={{ width: '82%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredConversations.length > 0 ? (
            filteredConversations.map((c, i) => {
              const other = c.otherParticipant || {};
              const name = other.firstName ? `${other.firstName} ${other.lastName || ''}`.trim() : 'Participant';
              const avatar = other.profilePhotoUrl || '';
              const isSelected = active === i;
              const lastMsg = c.lastMessage || {};
              const preview =
                lastMsg.type === 'call'
                  ? lastMsg.text || 'Call'
                  : (lastMsg.voiceUrl || lastMsg.type === 'voice')
                  ? '🎤 Voice message'
                  : lastMsg.text || 'No messages yet';
              const timeDisplay = formatChatTime(c.lastMessageAt || lastMsg.createdAt || c.updatedAt);

              return (
                <button
                  type="button"
                  className={`chat ${isSelected ? 'is-active' : ''}`}
                  key={c._id || i}
                  onClick={() => setActive(i)}
                >
                  <span className="chat__avatar">
                    <AvatarCircle src={avatar} name={name} size={50} />
                    <i />
                  </span>
                  <span className="chat__body">
                    <b>{name}</b>
                    <small>
                      {lastMsg.type === 'call' ? <FiPhone size={12} /> : lastMsg.type === 'voice' ? <FiMic size={12} /> : null} {preview}
                    </small>
                  </span>
                  <span className="chat__meta">
                    <small>{timeDisplay}</small>
                    {c.unreadCount > 0 ? <em>{c.unreadCount}</em> : <BsCheck2All color="#22c55e" />}
                  </span>
                  <FiMoreVertical className="chat__more" />
                </button>
              );
            })
          ) : conversations.length === 0 ? (
            <p style={{ color: '#888', fontSize: '14px', textAlign: 'center', padding: '24px 12px' }}>
              No conversations yet. Message a host from a vehicle listing to start chatting.
            </p>
          ) : (
            <p style={{ color: '#888', fontSize: '14px', textAlign: 'center', padding: '20px 0' }}>No conversations match your search</p>
          )}
          </div>
        </aside>

        <section className="thread">
          <header className="thread__head" style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              {activeConv ? (
                <>
                  <div style={{ position: 'relative' }}>
                    <AvatarCircle src={activeAvatar} name={activeOtherName} size={60} />
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 2,
                        right: 2,
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: presence.online ? '#22c55e' : '#94a3b8',
                        border: '2px solid #fff',
                      }}
                    />
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '18px' }}>{activeOtherName}</h2>
                    {presence.online ? (
                      <small style={{ color: '#16a34a', fontWeight: 600 }}>● Online</small>
                    ) : (
                      <small style={{ color: '#94a3b8' }}>
                        {presence.lastSeenAt ? `Last seen ${formatChatTime(presence.lastSeenAt)}` : 'Offline'}
                      </small>
                    )}
                  </div>
                </>
              ) : (
                <h2 style={{ margin: 0, fontSize: '18px', color: '#64748b' }}>Select a conversation</h2>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="icon-btn"
                title="Start Voice Call"
                onClick={() => handleStartCall('audio')}
                disabled={!activeConvId}
              >
                <FiPhone size={18} />
              </button>
              <button
                type="button"
                className="icon-btn"
                title="Start Video Call"
                onClick={() => handleStartCall('video')}
                disabled={!activeConvId}
              >
                <FiVideo size={18} />
              </button>
              <button
                type="button"
                className="chip-btn"
                style={{ padding: '5px 10px', fontSize: '12px' }}
                onClick={() => {
                  const next = !showCallHistory;
                  setShowCallHistory(next);
                  if (next) loadCallHistory();
                }}
              >
                Call History
              </button>
            </div>
          </header>

          {(activeCall || callNotice) && (
            <div style={{ padding: '10px 16px', background: activeCall ? '#0f172a' : '#f8fafc', color: activeCall ? '#fff' : '#334155', fontSize: '13px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              {activeCall ? (
                <>
                  <span>
                    {activeCall.type === 'video' ? 'Video' : 'Voice'} call · <strong>{activeCall.status || 'ringing'}</strong>
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {activeCall.status === 'ringing' && (
                      <>
                        <button type="button" className="chip-btn" onClick={() => handleCallAction('accept')}>Accept</button>
                        <button type="button" className="chip-btn" onClick={() => handleCallAction('reject')}>Reject</button>
                        <button type="button" className="chip-btn" onClick={() => handleCallAction('cancel')}>Cancel</button>
                      </>
                    )}
                    <button type="button" className="chip-btn" onClick={() => handleToggleCallMedia({ audioMuted: !callMedia.audioMuted })}>
                      {callMedia.audioMuted ? 'Unmute' : 'Mute'}
                    </button>
                    <button type="button" className="chip-btn" onClick={() => handleToggleCallMedia({ speakerOn: !callMedia.speakerOn })}>
                      {callMedia.speakerOn ? 'Speaker Off' : 'Speaker On'}
                    </button>
                    <button type="button" className="chip-btn" onClick={() => handleToggleCallMedia({ videoEnabled: !callMedia.videoEnabled })}>
                      {callMedia.videoEnabled ? 'Cam Off' : 'Cam On'}
                    </button>
                    <button type="button" className="chip-btn" onClick={handleRefreshCallToken}>Refresh</button>
                    <button type="button" className="chip-btn" style={{ background: '#dc2626', color: '#fff' }} onClick={() => handleCallAction('end')}>End</button>
                  </div>
                </>
              ) : (
                <span>{callNotice}</span>
              )}
            </div>
          )}

          {showCallHistory && (
            <div style={{ padding: '12px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', maxHeight: '160px', overflowY: 'auto', fontSize: '12px' }}>
              <strong style={{ display: 'block', marginBottom: 6 }}>Recent Calls</strong>
              {callHistory.length === 0 ? (
                <span style={{ color: '#64748b' }}>No call history yet.</span>
              ) : (
                callHistory.map((c, ci) => (
                  <div key={c._id || ci} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #e2e8f0' }}>
                    <span>{c.type || 'audio'} · {c.status || 'completed'}</span>
                    <span style={{ color: '#64748b' }}>{formatChatTime(c.createdAt)}</span>
                  </div>
                ))
              )}
            </div>
          )}

          <div className="thread__msgs" ref={messagesContainerRef}>
            {loadingMsgs ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18, padding: '16px 0' }} aria-label="Loading messages">
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                  <span className="skeleton skeleton--circle" style={{ width: 34, height: 34, flexShrink: 0 }} />
                  <span className="skeleton" style={{ width: '48%', height: 42, borderRadius: 12 }} />
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', alignItems: 'flex-end' }}>
                  <span className="skeleton" style={{ width: '40%', height: 38, borderRadius: 12 }} />
                  <span className="skeleton skeleton--circle" style={{ width: 34, height: 34, flexShrink: 0 }} />
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                  <span className="skeleton skeleton--circle" style={{ width: 34, height: 34, flexShrink: 0 }} />
                  <span className="skeleton" style={{ width: '60%', height: 54, borderRadius: 12 }} />
                </div>
              </div>
            ) : messages.length > 0 ? (
              messages.map((m, idx) => {
                const isMe = m.sender === myUserId || (typeof m.sender === 'object' && m.sender?._id === myUserId);
                const myName = `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim();
                const senderPhoto = isMe ? (currentUser.profilePhotoUrl || '') : activeAvatar;
                const senderName = isMe ? myName : activeOtherName;
                const time = formatChatTime(m.createdAt);

                return (
                  <div key={m._id || idx} className={`msg ${isMe ? 'msg--me' : ''}`}>
                    {!isMe && <AvatarCircle src={senderPhoto} name={senderName} size={34} />}
                    <div>
                      <small>{time}</small>
                      {m.type === 'call' ? (
                        <p className={`bubble ${isMe ? 'bubble--me' : ''}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          {m.callMeta?.callType === 'video' ? <FiVideo size={16} /> : <FiPhone size={16} />}
                          <span>{m.text || 'Call session'}</span>
                        </p>
                      ) : (m.voiceUrl || m.fileUrl || m.type === 'voice') ? (
                        <div
                          className={`bubble ${isMe ? 'bubble--me' : ''}`}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                            padding: '10px 14px',
                            borderRadius: '14px',
                            background: isMe ? '#0a5cff' : '#f1f5f9',
                            color: isMe ? '#ffffff' : '#0f172a',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12px', opacity: 0.9 }}>
                            <FiMic size={14} /> Voice Message {m.voiceDurationSeconds ? `(${m.voiceDurationSeconds}s)` : ''}
                          </div>
                          {(m.voiceUrl || m.fileUrl) ? (
                            <audio
                              controls
                              src={m.voiceUrl || m.fileUrl}
                              style={{
                                height: '32px',
                                width: '220px',
                                outline: 'none',
                                borderRadius: '16px',
                              }}
                            />
                          ) : (
                            <span style={{ fontSize: '12px', fontStyle: 'italic' }}>Audio recording</span>
                          )}
                        </div>
                      ) : (
                        <p className={`bubble ${isMe ? 'bubble--me' : ''}`}>
                          {m.text}
                        </p>
                      )}
                      {m._id && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 }}>
                          {Array.isArray(m.reactions) && m.reactions.length > 0 && (
                            <span style={{ fontSize: '12px', background: '#f1f5f9', borderRadius: '999px', padding: '1px 6px' }}>
                              {m.reactions.map((r) => r.emoji || r).join(' ')}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setReactingMsgId(reactingMsgId === m._id ? null : m._id)}
                            title="React"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#94a3b8', padding: '0 4px' }}
                          >
                            +😊
                          </button>
                          {reactingMsgId === m._id && (
                            <span style={{ display: 'inline-flex', gap: 4, background: '#fff', border: '1px solid #e2e8f0', borderRadius: '999px', padding: '2px 6px' }}>
                              {['👍', '❤️', '😂', '😮', '🔥'].map((emo) => (
                                <button
                                  key={emo}
                                  type="button"
                                  onClick={() => handleReactMessage(m._id, emo)}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', padding: 0 }}
                                >
                                  {emo}
                                </button>
                              ))}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    {isMe && <AvatarCircle src={senderPhoto} name={senderName} size={34} />}
                  </div>
                );
              })
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#888' }}>
                <p>
                  {activeConv
                    ? 'No messages in this conversation yet. Send a message to start!'
                    : 'Select a conversation to view messages.'}
                </p>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Voice recording bar or Blocked warning or Normal composer */}
          {recording ? (
            <div
              className="composer"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                background: '#fef2f2',
                border: '1px solid #fecaca',
                padding: '10px 16px',
                borderRadius: '12px',
              }}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  background: '#ef4444',
                  display: 'inline-block',
                }}
              />
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#991b1b', minWidth: '45px' }}>
                {Math.floor(recordSeconds / 60)}:{String(recordSeconds % 60).padStart(2, '0')}
              </span>
              <span style={{ fontSize: '13px', color: '#b91c1c', flex: 1 }}>
                Recording voice message...
              </span>
              <button
                type="button"
                className="chip-btn"
                style={{ background: '#fff', color: '#dc2626', border: '1px solid #fca5a5' }}
                onClick={cancelRecording}
                disabled={uploadingVoice}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '6px 16px', fontSize: '13px' }}
                onClick={sendVoiceRecording}
                disabled={uploadingVoice}
              >
                {uploadingVoice ? 'Uploading...' : 'Send Voice'}
              </button>
            </div>
          ) : isBlockedAny ? (
            <div
              style={{
                padding: '16px 20px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '12px',
                margin: '12px 0',
                color: '#991b1b',
                fontSize: '14px',
                textAlign: 'center',
              }}
            >
              <strong>Conversation Blocked</strong>
              <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#b91c1c' }}>
                {isBlockedByMe
                  ? 'You have blocked this conversation. Click "Unblock User" in the details panel to resume messaging.'
                  : 'This conversation has been blocked by the other participant.'}
              </p>
            </div>
          ) : (
            <form
              className="composer"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <input
                placeholder="Type your message..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={sending}
              />
              <button
                type="button"
                onClick={startRecording}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px', color: '#0a5cff' }}
                title="Record voice message"
              >
                <FiMic size={22} />
              </button>
              <FiImage size={22} style={{ cursor: 'pointer' }} />
              <FiSmile size={22} style={{ cursor: 'pointer' }} />
              <button type="submit" aria-label="Send" disabled={sending || !text.trim()}>
                <FiSend size={22} />
              </button>
              <FiMapPin size={22} style={{ cursor: 'pointer' }} />
            </form>
          )}
        </section>

        <aside className="contact-card">
          {!activeConv ? (
            <p style={{ color: '#64748b', fontSize: '14px', textAlign: 'center', padding: '32px 12px', margin: 0 }}>
              Select a conversation to view details.
            </p>
          ) : (
            <>
              <AvatarCircle
                className="contact-card__avatar"
                src={activeAvatar}
                name={activeOtherName}
                size={94}
              />
              <b>{activeOtherName}</b>
              <small>@{activeOtherName.toLowerCase().replace(/\s+/g, '')}</small>
              {activeVehicle && (
                <>
                  {activeVehicle.style && <h4>{activeVehicle.style}</h4>}
                  {(vehicleRating != null || vehicleTitle) && (
                    <p>
                      {vehicleRating != null && (
                        <>
                          <FaStar color="#FDB022" /> {Number(vehicleRating).toFixed(1)}
                        </>
                      )}
                      {vehicleTitle && <span>{vehicleTitle}</span>}
                    </p>
                  )}
                  {activeVehicle.seats && <p>{activeVehicle.seats} Seater Car</p>}
                  {(activeVehicle.make || activeVehicle.model) && (
                    <p className="contact-card__brand">
                      <TbBuildingSkyscraper /> {`${activeVehicle.make || ''} ${activeVehicle.model || ''}`.trim()}
                    </p>
                  )}
                  {activeVehicle.pricing?.dailyRate && (
                    <strong>${activeVehicle.pricing.dailyRate}/ day</strong>
                  )}

                  {vehiclePhotos.length > 0 && (
                    <div className="contact-card__gallery">
                      {vehiclePhotos.slice(0, 3).map((p, idx) => (
                        <img key={p.url || idx} src={p.url} alt={vehicleTitle || 'Vehicle'} />
                      ))}
                      {vehiclePhotos.length > 3 && (
                        <div>
                          {vehiclePhotos.slice(3, 6).map((p, idx) => (
                            <img key={p.url || idx} src={p.url} alt={vehicleTitle || 'Vehicle'} />
                          ))}
                          {vehiclePhotos.length > 6 && (
                            <span className="more">
                              <img src={vehiclePhotos[6].url} alt={vehicleTitle || 'Vehicle'} />
                              <b>+{vehiclePhotos.length - 6}</b>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {modNotice && (
                <div
                  style={{
                    padding: '8px 12px',
                    background: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    borderRadius: '8px',
                    color: '#065f46',
                    fontSize: '12px',
                    margin: '12px 0',
                    textAlign: 'center',
                  }}
                >
                  <FiCheckCircle size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  {modNotice}
                </div>
              )}

              {isBlockedByMe ? (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{
                    width: '100%',
                    borderColor: '#0a5cff',
                    color: '#0a5cff',
                    fontWeight: 600,
                    height: '46px',
                    borderRadius: '8px',
                    marginTop: '12px',
                  }}
                  onClick={handleUnblockUser}
                  disabled={blocking}
                >
                  {blocking ? 'Unblocking...' : 'Unblock User'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-block-red"
                  style={{ marginTop: '12px' }}
                  onClick={handleBlockUser}
                  disabled={blocking}
                >
                  {blocking ? 'Blocking...' : 'Block User'}
                </button>
              )}
            </>
          )}
        </aside>
      </div>
    </Layout>
  );
}

