import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';

/**
 * 根据路径表达式从对象中提取值
 * 支持: "key", "key.subkey", "key[0]", "key[0].subkey" 等
 */
const getValueByPath = (obj, path) => {
  if (!path || !obj) return undefined;

  const segments = path
    .replace(/\[(\d+)\]/g, '.$1') // 将 [0] 转为 .0
    .split('.')
    .filter(Boolean);

  let current = obj;
  for (const segment of segments) {
    if (current === null || current === undefined) return undefined;
    if (typeof current !== 'object') return undefined;
    current = Array.isArray(current) ? current[parseInt(segment, 10)] : current[segment];
  }
  return current;
};

const JsonPathFilter = ({ data, onFilterResult }) => {
  const [path, setPath] = useState('');

  const filteredResult = useMemo(() => {
    if (!path.trim() || !data) return null;

    try {
      const result = getValueByPath(data, path.trim());
      return { value: result, error: null };
    } catch (e) {
      return { value: null, error: e.message };
    }
  }, [path, data]);

  const handleApply = () => {
    if (filteredResult && filteredResult.value !== undefined && !filteredResult.error) {
      onFilterResult(filteredResult.value);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
        <input
          type="text"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          placeholder="输入路径筛选，如: data.items[0].name"
          className="w-full pl-8 pr-3 py-1.5 text-xs font-mono rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>
      <button
        onClick={handleApply}
        disabled={!filteredResult || filteredResult.value === undefined || filteredResult.error}
        className="px-2.5 py-1.5 text-xs font-medium rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        筛选
      </button>
      {path.trim() && filteredResult && (
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {filteredResult.error
            ? '路径无效'
            : filteredResult.value === undefined
              ? '未找到'
              : '✓'}
        </span>
      )}
    </div>
  );
};

export default JsonPathFilter;
