import React, { useState, useEffect, useRef } from 'react';

const PerformanceMonitor = ({ enabled = false }) => {
  const [apiCalls, setApiCalls] = useState(0);
  const [lastCall, setLastCall] = useState(null);
  const [callHistory, setCallHistory] = useState([]);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!enabled) return;

    // Monitor API calls by intercepting fetch
    const originalFetch = window.fetch;
    let callCount = 0;

    window.fetch = async (...args) => {
      callCount++;
      const timestamp = new Date().toISOString();
      const url = args[0];
      
      setApiCalls(prev => prev + 1);
      setLastCall(timestamp);
      setCallHistory(prev => [...prev.slice(-9), { url, timestamp, count: callCount }]);

      try {
        const result = await originalFetch(...args);
        return result;
      } catch (error) {
        console.error('API call failed:', error);
        throw error;
      }
    };

    // Reset counter every 10 seconds
    intervalRef.current = setInterval(() => {
      setApiCalls(0);
    }, 10000);

    return () => {
      window.fetch = originalFetch;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-black/80 text-white p-3 rounded-lg text-xs font-mono z-50">
      <div className="mb-2">
        <div>API Calls: {apiCalls}/10s</div>
        <div>Last Call: {lastCall ? new Date(lastCall).toLocaleTimeString() : 'None'}</div>
      </div>
      <div className="max-h-32 overflow-y-auto">
        {callHistory.map((call, index) => (
          <div key={index} className="text-xs opacity-70 truncate">
            {call.timestamp.split('T')[1].split('.')[0]} - {call.url}
          </div>
        ))}
      </div>
    </div>
  );
};

export default PerformanceMonitor;
