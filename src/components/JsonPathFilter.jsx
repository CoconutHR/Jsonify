import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';

/**
 * 根据路径表达式从对象中提取值
 * 支持: "key", "key.subkey", "key[0]", "key[0].subkey" 等
 */
const getValueByPath = (obj, path) => {
  if (!path || !obj) return undefined;

  const segments = path
    .replace(/\[(\d+)\]/g, '.$1')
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

/**
 * 递归搜索对象中键或值包含关键字的所有条目
 * 返回匹配的 key-value 对组成的对象
 */
const searchByKeyword = (obj, keyword) => {
  const results = {};
  const lowerKeyword = keyword.toLowerCase();

  const search = (value, currentPath) => {
    if (value === null || value === undefined) {
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item, idx) => {
        search(item, `${currentPath}[${idx}]`);
      });
      return;
    }

    if (typeof value === 'object') {
      Object.entries(value).forEach(([key, val]) => {
        const path = currentPath ? `${currentPath}.${key}` : key;

        // 检查键名是否匹配
        if (key.toLowerCase().includes(lowerKeyword)) {
          results[path] = val;
        }
        // 检查值是否匹配（基础类型直接转字符串比较）
        else if (typeof val !== 'object' || val === null) {
          if (String(val).toLowerCase().includes(lowerKeyword)) {
            results[path] = val;
          }
        }

        // 继续递归搜索子节点
        if (typeof val === 'object' && val !== null) {
          search(val, path);
        }
      });
      return;
    }
  };

  search(obj, '');
  return results;
};

/**
 * 判断输入是否是路径模式
 * 包含 . 或 [ 就认为是路径
 */
const isPathQuery = (input) => {
  return /[.\[]/.test(input);
};

const JsonPathFilter = ({ data, onFilterResult }) => {
  const [query, setQuery] = useState('');

  const filteredResult = useMemo(() => {
    if (!query.trim() || !data) return null;

    const trimmed = query.trim();

    if (isPathQuery(trimmed)) {
      // 路径模式
      try {
        const result = getValueByPath(data, trimmed);
        if (result === undefined) {
          return { value: undefined, error: null, mode: 'path', count: 0 };
        }
        return { value: result, error: null, mode: 'path', count: 1 };
      } catch (e) {
        return { value: null, error: e.message, mode: 'path', count: 0 };
      }
    } else {
      // 关键字搜索模式
      try {
        const results = searchByKeyword(data, trimmed);
        const count = Object.keys(results).length;
        if (count === 0) {
          return { value: undefined, error: null, mode: 'keyword', count: 0 };
        }
        return { value: results, error: null, mode: 'keyword', count };
      } catch (e) {
        return { value: null, error: e.message, mode: 'keyword', count: 0 };
      }
    }
  }, [query, data]);

  const handleApply = () => {
    if (filteredResult && filteredResult.value !== undefined && filteredResult.value !== null && !filteredResult.error) {
      onFilterResult(filteredResult.value);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleApply();
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="关键字搜索键/值，或路径筛选如: data.items[0].name"
          className="w-full pl-8 pr-3 py-1.5 text-xs font-mono rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>
      <button
        onClick={handleApply}
        disabled={!filteredResult || filteredResult.value === undefined || filteredResult.value === null || filteredResult.error}
        className="px-2.5 py-1.5 text-xs font-medium rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        筛选
      </button>
      {query.trim() && filteredResult && (
        <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
          {filteredResult.error
            ? '查询出错'
            : filteredResult.value === undefined || filteredResult.value === null
              ? '未找到'
              : filteredResult.mode === 'keyword'
                ? `${filteredResult.count} 项匹配`
                : '✓'}
        </span>
      )}
    </div>
  );
};

export default JsonPathFilter;
