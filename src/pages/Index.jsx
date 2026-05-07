import React from 'react';
import JsonFormatter from '@/components/JsonFormatter';
import ThemeToggle from '@/components/ThemeToggle';

const Index = () => {
  return (
    <div className="min-h-screen py-8 px-6 relative bg-gray-50 dark:bg-gray-950">
      {/* 方格背景 */}
      <div
        className="absolute inset-0 opacity-[0.02] dark:opacity-[0.05]"
        style={{
          backgroundImage: `
            linear-gradient(to right, currentColor 1px, transparent 1px),
            linear-gradient(to bottom, currentColor 1px, transparent 1px)
          `,
          backgroundSize: '20px 20px'
        }}
      />

      <div className="max-w-[1800px] mx-auto relative z-10">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-1 text-gray-900 dark:text-gray-100">
              JSON 格式化工具
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              递归解析和美化显示复杂的 JSON 数据结构
            </p>
          </div>
          <ThemeToggle />
        </div>

        <JsonFormatter />
      </div>
    </div>
  );
};

export default Index;
