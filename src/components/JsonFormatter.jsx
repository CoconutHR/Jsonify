
import { CardContent, CardHeader, Card, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import ColumnFormatter from './ColumnFormatter';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Copy, Check, AlertCircle, AlertTriangle } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import FileUploader from './FileUploader';
const JsonFormatter = () => {
  const [inputJson, setInputJson] = useState('');
  const [formattedData, setFormattedData] = useState(null);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [copied, setCopied] = useState(false);
  const [fileData, setFileData] = useState(null);
  const [fileColumns, setFileColumns] = useState([]);

  // 递归解析值,支持多层嵌套的 JSON 字符串
  const parseValue = (value, depth = 0) => {
    // 防止无限递归
    if (depth > 10) return value;
    
    // 如果不是字符串,直接返回
    if (typeof value !== 'string') {
      // 如果是对象或数组,递归处理其内部值
      if (Array.isArray(value)) {
        return value.map(item => parseValue(item, depth + 1));
      } else if (typeof value === 'object' && value !== null) {
        const result = {};
        Object.keys(value).forEach(key => {
          result[key] = parseValue(value[key], depth + 1);
        });
        return result;
      }
      return value;
    }
    
    const trimmed = value.trim();
    
    // 尝试解析 JSON 字符串（仅当字符串看起来像合法 JSON 时才尝试）
    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || 
        (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        const parsed = JSON.parse(trimmed);
        // 递归解析嵌套的值
        return parseValue(parsed, depth + 1);
      } catch {
        // 如果解析失败,尝试修复后再解析
        try {
          const fixed = tryFixJson(trimmed);
          const parsed = JSON.parse(fixed);
          // 递归解析嵌套的值
          return parseValue(parsed, depth + 1);
        } catch {
          // 解析失败，直接返回原始字符串，不做额外处理
        }
      }
    }
    
    return value;
  };

  // 尝试修复常见的 JSON 格式问题
  const tryFixJson = (jsonStr) => {
    let fixed = jsonStr.trim();
    
    // 1. 尝试修复缺少引号的键名
    fixed = fixed.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');
    
    // 2. 尝试修复单引号
    fixed = fixed.replace(/'/g, '"');
    
    // 3. 尝试移除末尾多余的逗号
    fixed = fixed.replace(/,(\s*[}\]])/g, '$1');
    
    // 4. 尝试修复未闭合的括号
    const openBraces = (fixed.match(/{/g) || []).length;
    const closeBraces = (fixed.match(/}/g) || []).length;
    if (openBraces > closeBraces) {
      fixed += '}'.repeat(openBraces - closeBraces);
    }
    
    const openBrackets = (fixed.match(/\[/g) || []).length;
    const closeBrackets = (fixed.match(/]/g) || []).length;
    if (openBrackets > closeBrackets) {
      fixed += ']'.repeat(openBrackets - closeBrackets);
    }
    
    return fixed;
  };

  const formatJson = (jsonText) => {
    setError('');
    setWarning('');
    setFormattedData(null);
    
    if (!jsonText || !jsonText.trim()) {
      return;
    }
    
    let jsonToParse = jsonText.trim();
    
    try {
      // 首先尝试直接解析
      const parsed = JSON.parse(jsonToParse);
      const formatted = {};
      
      Object.keys(parsed).forEach(key => {
        formatted[key] = parseValue(parsed[key]);
      });
      
      setFormattedData(formatted);
      toast.success('JSON 解析成功');
    } catch (firstError) {
      // 如果直接解析失败,尝试修复后再解析
      try {
        const fixedJson = tryFixJson(jsonToParse);
        const parsed = JSON.parse(fixedJson);
        const formatted = {};
        
        Object.keys(parsed).forEach(key => {
          formatted[key] = parseValue(parsed[key]);
        });
        
        setFormattedData(formatted);
        setWarning('检测到 JSON 格式问题,已自动修复并解析。建议检查原始数据格式。');
        toast.warning('已自动修复格式问题');
      } catch (secondError) {
        // 如果修复后仍然失败,显示详细错误信息
        setError(`JSON 解析失败: ${firstError.message}。尝试自动修复后仍无法解析: ${secondError.message}`);
        toast.error('JSON 格式错误,无法解析');
      }
    }
  };

  // 监听输入变化,自动格式化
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
  }, [inputJson]);

  // 递归将对象/数组中所有字符串值的字面量转义序列替换为真实字符
  const unescapeStrings = (val) => {
    if (typeof val === 'string') {
      return val
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, '\t')
        .replace(/\\r/g, '\r');
    }
    if (Array.isArray(val)) {
      return val.map(unescapeStrings);
    }
    if (typeof val === 'object' && val !== null) {
      const result = {};
      Object.keys(val).forEach(k => { result[k] = unescapeStrings(val[k]); });
      return result;
    }
    return val;
  };

  const copyToClipboard = () => {
    if (formattedData) {
      navigator.clipboard.writeText(JSON.stringify(unescapeStrings(formattedData), null, 2));
      setCopied(true);
      toast.success('已复制到剪贴板');
      setTimeout(() => setCopied(false), 2000);
    }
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
        <Card className="shadow-none" style={{ border: '1px solid rgba(17, 24, 39, 0.15)' }}>
          <CardHeader className="pb-2 pt-3 px-4" style={{ borderBottom: '1px solid rgba(17, 24, 39, 0.1)' }}>
            <CardTitle className="text-sm font-bold uppercase tracking-wide" style={{ color: 'rgb(17, 24, 39)' }}>
              JSON 输入
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-3 pb-3 px-4">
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
          <Card className="shadow-none" style={{ border: '1px solid rgba(17, 24, 39, 0.15)' }}>
            <CardHeader className="pb-2 pt-3 px-4" style={{ borderBottom: '1px solid rgba(17, 24, 39, 0.1)' }}>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold uppercase tracking-wide" style={{ color: 'rgb(17, 24, 39)' }}>
                  格式化结果
                </CardTitle>
                <button
                  onClick={copyToClipboard}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded uppercase tracking-wide transition-colors"
                  style={{ 
                    border: '2px solid rgb(17, 24, 39)',
                    backgroundColor: 'rgb(255, 255, 255)',
                    color: 'rgb(17, 24, 39)',
                    outline: 'none'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgb(243, 244, 246)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgb(255, 255, 255)'}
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
            </CardHeader>
            <CardContent className="pt-3 pb-3 px-4">
              <div className="p-3 rounded overflow-x-auto overflow-y-auto max-h-[600px]" style={{ 
                backgroundColor: 'rgb(249, 250, 251)',
                border: '2px solid rgba(17, 24, 39, 0.15)'
              }}>
                <div className="space-y-2 min-w-max">
                  {Object.entries(formattedData).map(([key, value]) => {
                    const isComplex = typeof value === 'object' && value !== null;
                    return (
                      <div key={key} className="pb-2 last:border-b-0" style={{ borderBottom: '2px solid rgba(17, 24, 39, 0.1)' }}>
                        {isComplex ? (
                          <div className="flex flex-col gap-1">
                            <span className="font-mono text-sm font-bold uppercase" style={{ color: 'rgb(29, 78, 216)' }}>{key}:</span>
                            <div className="pl-12">{renderValue(value)}</div>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <span className="font-mono text-sm font-bold min-w-fit uppercase" style={{ color: 'rgb(29, 78, 216)' }}>{key}:</span>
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
