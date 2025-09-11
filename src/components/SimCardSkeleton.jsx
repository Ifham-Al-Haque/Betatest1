import React from 'react';
import { motion } from 'framer-motion';

const SimCardSkeleton = ({ isDark }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`rounded-2xl shadow-lg border p-6 ${
        isDark 
          ? 'bg-slate-800/80 border-slate-700/50' 
          : 'bg-white border-gray-200/50'
      }`}
    >
      {/* Header Skeleton */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl ${
            isDark ? 'bg-slate-700' : 'bg-gray-200'
          } animate-pulse`} />
          <div className="space-y-2">
            <div className={`h-6 w-32 rounded ${
              isDark ? 'bg-slate-700' : 'bg-gray-200'
            } animate-pulse`} />
            <div className={`h-4 w-24 rounded ${
              isDark ? 'bg-slate-700' : 'bg-gray-200'
            } animate-pulse`} />
          </div>
        </div>
        <div className="flex gap-2">
          <div className={`w-8 h-8 rounded-lg ${
            isDark ? 'bg-slate-700' : 'bg-gray-200'
          } animate-pulse`} />
          <div className={`w-8 h-8 rounded-lg ${
            isDark ? 'bg-slate-700' : 'bg-gray-200'
          } animate-pulse`} />
        </div>
      </div>

      {/* Status and Package Type Skeleton */}
      <div className="flex items-center gap-3 mb-6">
        <div className={`h-6 w-16 rounded-full ${
          isDark ? 'bg-slate-700' : 'bg-gray-200'
        } animate-pulse`} />
        <div className={`h-6 w-20 rounded-full ${
          isDark ? 'bg-slate-700' : 'bg-gray-200'
        } animate-pulse`} />
      </div>

      {/* Key Information Skeleton */}
      <div className="space-y-4 mb-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className={`p-3 rounded-xl ${
            isDark ? 'bg-slate-700/50' : 'bg-gray-50'
          }`}>
            <div className="flex items-center justify-between">
              <div className={`h-4 w-20 rounded ${
                isDark ? 'bg-slate-600' : 'bg-gray-200'
              } animate-pulse`} />
              <div className={`h-4 w-16 rounded ${
                isDark ? 'bg-slate-600' : 'bg-gray-200'
              } animate-pulse`} />
            </div>
          </div>
        ))}
      </div>

      {/* Footer Skeleton */}
      <div className={`p-3 rounded-xl ${
        isDark ? 'bg-slate-700/50' : 'bg-gray-50'
      }`}>
        <div className="flex items-center justify-between">
          <div className={`h-3 w-24 rounded ${
            isDark ? 'bg-slate-600' : 'bg-gray-200'
          } animate-pulse`} />
          <div className={`h-3 w-20 rounded ${
            isDark ? 'bg-slate-600' : 'bg-gray-200'
          } animate-pulse`} />
        </div>
      </div>
    </motion.div>
  );
};

export default SimCardSkeleton;
