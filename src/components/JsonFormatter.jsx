import { CardContent, CardHeader, Card, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import ColumnFormatter from './ColumnFormatter';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Copy, Check, AlertCircle, AlertTriangle, RotateCcw } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import FileUploader from './FileUploader';
import JsonPathFilter from './JsonPathFilter';
import UrlLoader from './UrlLoader';
import { formatJsonText, parseValue, unescapeStrings } from '@/lib/json-parser';

const JsonFormatter = () => {
  const [inputJson, setInputJson] = useState('');
  const [formattedData, setFormattedData] = useState(null);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [copied, setCopied] = useState(false);
  const [fileData, setFileData] = useState(null);
  const [fileColumns, setFileColumns] = useState([]);
  const [filteredData, setFilteredData] = useState(null);

  const formatJson = useCallback((jsonText) => {
    const { data, error: err, warning: warn } = formatJsonText(jsonText);
    setFormattedData(data);
    setError(err);
    setWarning(warn);

    if (data && !warn) {
      toast.success('JSON 解析成功');
    } else if (data && warn) {
      toast.warning('已自动修复格式问题');
    } else if (err) {
      toast.error('JSON 格式错误，无法解析');
    }
  }, []);

  // 监听输入变化，自动格式化
  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputJson.trim()) {
        formatJson(inputJson);
      } else {
        setFormattedData(null);
        setError('');
        setWarning('');
      }
    }, 500); // 500ms 防抖

    return () => clearTimeout(timer);
  }, [inputJson, formatJson]);

  const copyToClipboard = () => {
    const dataToCopy = filteredData || formattedData;
    if (dataToCopy) {
      navigator.clipboard.writeText(JSON.stringify(unescapeStrings(dataToCopy), null, 2));
      setCopied(true);
      toast.success('已复制到剪贴板');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleUrlLoaded = (jsonText) => {
    setInputJson(jsonText);
  };

  const handleFilterResult = (result) => {
    if (typeof result === 'object' && result !== null) {
      setFilteredData(result);
    } else {
      setFilteredData({ __value__: result });
    }
    toast.success('路径筛选已应用');
  };

  const resetFilter = () => {
    setFilteredData(null);
  };

  const handleFileProcessed = (data, columns) => {
    setFileData(data);
    setFileColumns(columns);
  };

  const renderValue = (value, depth = 0) => {
    const indent = depth * 16;

    if (value === null || value === undefined) {
      return <span className="font-mono text-sm" style={{ color: 'rgba(17, 24, 39, 0.5)' }}>null</span>;
    }

    if (typeof value === 'boolean') {
      return <span className="font-mono text-sm font-semibold" style={{ color: 'rgb(37, 99, 235)' }}>{value.toString()}</span>;
    }

    if (typeof value === 'number') {
      return <span className="font-mono text-sm font-semibold" style={{ color: 'rgb(22, 163, 74)' }}>{value}</span>;
    }

    if (Array.isArray(value)) {
      if (value.length === 0) {
        return <span className="font-mono text-sm" style={{ color: 'rgba(17, 24, 39, 0.5)' }}>[]</span>;
      }

      // 检查是否是特殊格式的键值对数组
      if (value.every(item => typeof item === 'object' && item !== null && item.key && item.value !== undefined)) {
        return (
          <div className="space-y-1.5">
            {value.map((item, idx) => (
              <div key={idx} style={{ paddingLeft: `${indent + 16}px` }}>
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-sm font-medium" style={{ color: 'rgb(126, 34, 206)' }}>{item.key}:</span>
                  <div className="pl-4">
                    {typeof item.value === 'string' && (item.value.includes('\n') || item.value.length > 100) ? (
                      <div className="whitespace-pre-wrap p-2.5 rounded font-mono text-xs leading-relaxed" style={{
                        color: 'rgb(17, 24, 39)',
                        backgroundColor: 'rgb(255, 255, 255)',
                        border: '1px solid rgba(17, 24, 39, 0.15)'
                      }}>
                        {item.value}
                      </div>
                    ) : (
                      renderValue(item.value, depth + 1)
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        );
      }

      // 普通数组
      return (
        <div className="space-y-1">
          {value.map((item, idx) => (
            <div key={idx} style={{ paddingLeft: `${indent + 16}px` }}>
              <span className="font-mono text-sm mr-2" style={{ color: 'rgba(17, 24, 39, 0.6)' }}>[{idx}]</span>
              {renderValue(item, depth + 1)}
            </div>
          ))}
        </div>
      );
    }

    if (typeof value === 'object') {
      return (
        <div className="space-y-1.5">
          {Object.entries(value).map(([key, val]) => {
            const valIsComplex = typeof val === 'object' && val !== null;
            return (
              <div key={key} style={{ paddingLeft: `${indent + 16}px` }}>
                {valIsComplex ? (
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono text-sm font-medium" style={{ color: 'rgb(126, 34, 206)' }}>{key}:</span>
                    <div style={{ paddingLeft: '24px' }}>{renderValue(val, depth + 1)}</div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <span className="font-mono text-sm font-medium min-w-fit" style={{ color: 'rgb(126, 34, 206)' }}>{key}:</span>
                    <div className="flex-1 min-w-0">{renderValue(val, depth + 1)}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    // 字符串处理：将字面量转义序列替换为真实字符
    const stringValue = String(value)
      .replace(/\\n/g, '\n')
      .replace(/\\t/g, '\t')
      .replace(/\\r/g, '\r');

    // 检查是否包含换行符
    if (stringValue.includes('\n')) {
      return (
        <div className="whitespace-pre-wrap p-2.5 rounded font-mono text-xs leading-relaxed" style={{
          color: 'rgb(17, 24, 39)',
          backgroundColor: 'rgb(255, 255, 255)',
          border: '1px solid rgba(17, 24, 39, 0.15)'
        }}>
          {stringValue}
        </div>
      );
    }

    // 检查是否是长文本(超过100字符)
    if (stringValue.length > 100) {
      return (
        <div className="whitespace-pre-wrap p-2.5 rounded font-mono text-xs leading-relaxed break-all" style={{
          color: 'rgb(17, 24, 39)',
          backgroundColor: 'rgb(255, 255, 255)',
          border: '1px solid rgba(17, 24, 39, 0.15)'
        }}>
          {stringValue}
        </div>
      );
    }

    // 检查是否是时间格式
    if (/^\d{4}-\d{2}-\d{2}/.test(stringValue) || /^\d{8}\s\d{2}:\d{2}:\d{2}$/.test(stringValue)) {
      return <span className="font-mono text-sm font-medium" style={{ color: 'rgb(234, 88, 12)' }}>{stringValue}</span>;
    }

    // 检查是否是数字字符串
    if (/^\d+$/.test(stringValue)) {
      return <span className="font-mono text-sm" style={{ color: 'rgb(22, 163, 74)' }}>{stringValue}</span>;
    }

    return <span className="font-mono text-sm" style={{ color: 'rgb(17, 24, 39)' }}>{stringValue}</span>;
  };

  return (
    <Tabs defaultValue="json" className="space-y-4">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="json">JSON 格式化</TabsTrigger>
        <TabsTrigger value="file">文件批量处理</TabsTrigger>
      </TabsList>

      <TabsContent value="json" className="space-y-4">
        <Card className="shadow-none border-gray-200 dark:border-gray-700">
          <CardHeader className="pb-2 pt-3 px-4 border-b border-gray-100 dark:border-gray-800">
            <CardTitle className="text-sm font-bold uppercase tracking-wide text-gray-900 dark:text-gray-100">
              JSON 输入
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 pb-3 px-4 space-y-3">
            <UrlLoader onJsonLoaded={handleUrlLoaded} />
            <Textarea
              placeholder="粘贴 JSON 数据..."
              value={inputJson}
              onChange={(e) => setInputJson(e.target.value)}
              className="min-h-[120px] font-mono text-xs resize-none border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
              style={{
                backgroundColor: 'rgb(255, 255, 255)',
                color: 'rgb(17, 24, 39)',
                border: '1px solid rgba(17, 24, 39, 0.15)',
                outline: 'none',
                boxShadow: 'none'
              }}
            />
            {warning && (
              <div className="flex items-start gap-2 p-2 rounded mt-2" style={{
                color: 'rgb(146, 64, 14)',
                backgroundColor: 'rgb(254, 243, 199)',
                border: '1px solid rgb(251, 191, 36)'
              }}>
                <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
                <div className="flex-1 text-xs">
                  <p className="font-semibold mb-0.5">格式警告</p>
                  <p>{warning}</p>
                </div>
              </div>
            )}
            {error && (
              <div className="flex items-start gap-2 p-2 rounded mt-2" style={{
                color: 'rgb(127, 29, 29)',
                backgroundColor: 'rgb(254, 226, 226)',
                border: '1px solid rgb(248, 113, 113)'
              }}>
                <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                <div className="flex-1 text-xs">
                  <p className="font-semibold mb-0.5">解析错误</p>
                  <p>{error}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {formattedData && (
          <Card className="shadow-none border-gray-200 dark:border-gray-700">
            <CardHeader className="pb-2 pt-3 px-4 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold uppercase tracking-wide text-gray-900 dark:text-gray-100">
                  {filteredData ? '筛选结果' : '格式化结果'}
                </CardTitle>
                <div className="flex items-center gap-2">
                  {filteredData && (
                    <button
                      onClick={resetFilter}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      <RotateCcw size={12} />
                      重置
                    </button>
                  )}
                  <button
                    onClick={copyToClipboard}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded uppercase tracking-wide transition-colors border-2 border-gray-900 dark:border-gray-100 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    {copied ? (
                      <>
                        <Check size={14} />
                        已复制
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        复制
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="mt-2">
                <JsonPathFilter data={formattedData} onFilterResult={handleFilterResult} />
              </div>
            </CardHeader>
            <CardContent className="pt-3 pb-3 px-4">
              <div className="p-3 rounded overflow-x-auto overflow-y-auto max-h-[600px] bg-gray-50 dark:bg-gray-900 border-2 border-gray-200 dark:border-gray-700">
                <div className="space-y-2 min-w-max">
                  {Object.entries(filteredData || formattedData).map(([key, value]) => {
                    const isComplex = typeof value === 'object' && value !== null;
                    return (
                      <div key={key} className="pb-2 last:border-b-0 border-b-2 border-gray-200 dark:border-gray-700">
                        {isComplex ? (
                          <div className="flex flex-col gap-1">
                            <span className="font-mono text-sm font-bold uppercase text-blue-700 dark:text-blue-400">{key}:</span>
                            <div className="pl-12">{renderValue(value)}</div>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <span className="font-mono text-sm font-bold min-w-fit uppercase text-blue-700 dark:text-blue-400">{key}:</span>
                            <div className="flex-1 min-w-0">{renderValue(value)}</div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </TabsContent>

      <TabsContent value="file" className="space-y-4">
        <Card className="shadow-none" style={{ border: '1px solid rgba(17, 24, 39, 0.15)' }}>
          <CardHeader className="pb-2 pt-3 px-4" style={{ borderBottom: '1px solid rgba(17, 24, 39, 0.1)' }}>
            <CardTitle className="text-sm font-bold uppercase tracking-wide" style={{ color: 'rgb(17, 24, 39)' }}>
              上传文件
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 pb-3 px-4">
            <FileUploader onFileProcessed={handleFileProcessed} />
          </CardContent>
        </Card>

        {fileData && fileColumns.length > 0 && (
          <Card className="shadow-none" style={{ border: '1px solid rgba(17, 24, 39, 0.15)' }}>
            <CardHeader className="pb-2 pt-3 px-4" style={{ borderBottom: '1px solid rgba(17, 24, 39, 0.1)' }}>
              <CardTitle className="text-sm font-bold uppercase tracking-wide" style={{ color: 'rgb(17, 24, 39)' }}>
                列格式化
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3 pb-3 px-4">
              <ColumnFormatter
                data={fileData}
                columns={fileColumns}
                parseValue={parseValue}
              />
            </CardContent>
          </Card>
        )}
      </TabsContent>
    </Tabs>
  );
};

export default JsonFormatter;
