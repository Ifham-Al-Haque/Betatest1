import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth } from './AuthContext';
import chatService from '../services/chatService';

const ChatContext = createContext();

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};

export const ChatProvider = ({ children }) => {
  const { user } = useAuth();
  
  // State
  const [conversations, setConversations] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [isTyping, setIsTyping] = useState({});
  const [loading, setLoading] = useState(false);
  
  // Real-time subscriptions
  const [subscriptions, setSubscriptions] = useState([]);

  // Memoize user ID to prevent unnecessary re-renders
  const userId = useMemo(() => user?.id, [user?.id]);

  // Throttling refs to prevent excessive API calls
  const lastConversationLoad = useRef(0);
  const lastOnlineUsersLoad = useRef(0);
  const lastStatusUpdate = useRef(0);
  const errorCount = useRef(0);
  const maxRetries = useRef(3);
  const THROTTLE_DELAY = 5000; // Increased to 5 seconds between calls

  // Load conversations with throttling
  const loadConversations = useCallback(async (force = false) => {
    if (!user) return;
    
    // Stop retrying if we've exceeded max retries
    if (errorCount.current >= maxRetries.current) {
      console.warn('Max retry attempts reached for conversations. Stopping retries.');
      return;
    }
    
    const now = Date.now();
    if (!force && now - lastConversationLoad.current < THROTTLE_DELAY) {
      console.log('Throttling conversation load request');
      return;
    }
    
    lastConversationLoad.current = now;
    
    try {
      setLoading(true);
      const data = await chatService.getConversations();
      setConversations(data);
      
      // Reset error count on success
      errorCount.current = 0;
      
      // Calculate total unread count
      const totalUnread = data.reduce((sum, conv) => sum + (conv.unread_count || 0), 0);
      setUnreadCount(totalUnread);
    } catch (error) {
      console.error('Failed to load conversations:', error);
      errorCount.current++;
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Load online users with throttling
  const loadOnlineUsers = useCallback(async (force = false) => {
    if (!user) return;
    
    const now = Date.now();
    if (!force && now - lastOnlineUsersLoad.current < THROTTLE_DELAY) {
      console.log('Throttling online users load request');
      return;
    }
    
    lastOnlineUsersLoad.current = now;
    
    try {
      const data = await chatService.getOnlineUsers();
      setOnlineUsers(data);
    } catch (error) {
      console.error('Failed to load online users:', error);
      // Don't increment error count for online users as it's not critical
    }
  }, [user?.id]);

  // Setup real-time subscriptions
  const setupSubscriptions = useCallback(async () => {
    if (!user) return;

    const subs = [];

    try {
      // Subscribe to new conversations
      const conversationSub = await chatService.subscribeToNewConversations(() => {
        loadConversations();
      });
      if (conversationSub) subs.push(conversationSub);

      // Subscribe to user status changes
      const statusSub = chatService.subscribeToUserStatus(() => {
        loadOnlineUsers();
      });
      if (statusSub) subs.push(statusSub);

      setSubscriptions(subs);
    } catch (error) {
      console.error('Error setting up subscriptions:', error);
      // Don't retry immediately to prevent infinite loops
      return;
    }
  }, [user?.id, loadConversations, loadOnlineUsers]);

  // Cleanup subscriptions
  const cleanupSubscriptions = useCallback(() => {
    subscriptions.forEach(sub => {
      if (sub && typeof sub.unsubscribe === 'function') {
        sub.unsubscribe();
      } else {
        chatService.unsubscribe(sub);
      }
    });
    setSubscriptions([]);
  }, [subscriptions]);

  // Update user online status with throttling
  const updateUserStatus = useCallback(async (isOnline, statusMessage = null, force = false) => {
    if (!user) return;
    
    const now = Date.now();
    if (!force && now - lastStatusUpdate.current < THROTTLE_DELAY) {
      console.log('Throttling user status update request');
      return;
    }
    
    lastStatusUpdate.current = now;
    
    try {
      const result = await chatService.updateUserStatus(isOnline, statusMessage);
      if (!result) {
        console.warn('User status update skipped (table not available or user not authenticated)');
      }
    } catch (error) {
      console.warn('Failed to update user status:', error.message);
      // Don't retry user status updates to prevent infinite loops
    }
  }, [user?.id]);

  // Mark conversation as read
  const markConversationAsRead = useCallback(async (conversationId) => {
    if (!user) return;
    
    try {
      await chatService.markMessagesAsRead(conversationId);
      
      // Update local state and unread count in one operation
      setConversations(prev => {
        const updatedConversations = prev.map(conv => 
          conv.id === conversationId 
            ? { ...conv, unread_count: 0 }
            : conv
        );
        
        // Calculate new total unread count
        const newTotalUnread = updatedConversations.reduce((sum, conv) => sum + (conv.unread_count || 0), 0);
        setUnreadCount(newTotalUnread);
        
        return updatedConversations;
      });
    } catch (error) {
      console.error('Failed to mark conversation as read:', error);
    }
  }, [user]);

  // Add new message to conversation
  const addMessageToConversation = useCallback((conversationId, message) => {
    setConversations(prev => prev.map(conv => {
      if (conv.id === conversationId) {
        return {
          ...conv,
          last_message_content: message.content,
          last_message_time: message.created_at,
          unread_count: conv.unread_count + (message.sender_id !== userId ? 1 : 0)
        };
      }
      return conv;
    }));
    
    // Update total unread count if message is from another user
    if (message.sender_id !== userId) {
      setUnreadCount(prev => prev + 1);
    }
  }, [userId]);

  // Update typing indicator
  const updateTypingIndicator = useCallback((conversationId, userId, isTyping) => {
    setIsTyping(prev => ({
      ...prev,
      [conversationId]: isTyping 
        ? [...(prev[conversationId] || []).filter(id => id !== userId), userId]
        : (prev[conversationId] || []).filter(id => id !== userId)
    }));
  }, []);

  // Initialize chat system - DISABLED to prevent infinite loops
  useEffect(() => {
    if (user) {
      // Temporarily disable chat functionality to prevent infinite loops
      console.log('Chat functionality temporarily disabled to prevent resource exhaustion');
      
      // Only load conversations once, no subscriptions
      loadConversations(true);
      
      // Set up page visibility change listener for online/offline status
      const handleVisibilityChange = () => {
        // Disabled to prevent infinite loops
        // updateUserStatus(!document.hidden);
      };
      
      document.addEventListener('visibilitychange', handleVisibilityChange);
      
      return () => {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        cleanupSubscriptions();
        // Disabled to prevent infinite loops
        // updateUserStatus(false, null, true);
      };
    }
  }, [user?.id, cleanupSubscriptions, loadConversations]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupSubscriptions();
    };
  }, [cleanupSubscriptions]);

  const value = {
    // State
    conversations,
    unreadCount,
    onlineUsers,
    isTyping,
    loading,
    
    // Actions
    loadConversations,
    loadOnlineUsers,
    markConversationAsRead,
    addMessageToConversation,
    updateTypingIndicator,
    updateUserStatus
  };

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  );
};
