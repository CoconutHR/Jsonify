import React from 'react';
import JsonFormatter from '@/components/JsonFormatter';

const Index = () => {
  return (
    <div className="min-h-screen py-8 px-6 relative" style={{ backgroundColor: 'rgb(250, 250, 250)' }}>
      {/* 方格背景 */}
      <div 
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgb(17, 24, 39) 1px, transparent 1px),
            linear-gradient(to bottom, rgb(17, 24, 39) 1px, transparent 1px)
          `,
          backgroundSize: '20px 20px'
        }}
      />
      
      <div className="max-w-[1800px] mx-auto relative z-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1" style={{ color: 'rgb(17, 24, 39)' }}>
            JSON 格式化工具
          </h1>
          <p className="text-xs" style={{ color: 'rgba(17, 24, 39, 0.5)' }}>
            递归解析和美化显示复杂的 JSON 数据结构
          </p>
        </div>
        
        <JsonFormatter />
      </div>
    </div>
  );
};

export default Index;
