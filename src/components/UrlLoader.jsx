import React, { useState } from 'react';
import { Link, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const UrlLoader = ({ onJsonLoaded }) => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const loadFromUrl = async () => {
    if (!url.trim()) {
      toast.error('请输入 URL');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(url.trim());
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const text = await response.text();
      onJsonLoaded(text);
      toast.success('JSON 加载成功');
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        toast.error('无法访问该 URL，可能存在跨域限制');
      } else {
        toast.error(`加载失败: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      loadFromUrl();
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Link size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入 JSON URL 地址加载数据"
          className="w-full pl-8 pr-3 py-1.5 text-xs font-mono rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>
      <button
        onClick={loadFromUrl}
        disabled={loading || !url.trim()}
        className="px-2.5 py-1.5 text-xs font-medium rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : '加载'}
      </button>
    </div>
  );
};

export default UrlLoader;
