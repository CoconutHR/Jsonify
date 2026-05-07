import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Download } from 'lucide-react';
import * as XLSX from 'xlsx';

const ColumnFormatter = ({ data, columns, parseValue }) => {
  const [selectedColumn, setSelectedColumn] = useState('');
  const [newColumnName, setNewColumnName] = useState('');
  const [formattedData, setFormattedData] = useState(null);

  const formatColumn = () => {
    if (!selectedColumn) {
      toast.error('请选择要格式化的列');
      return;
    }
    
    if (!newColumnName.trim()) {
      toast.error('请输入新列名称');
      return;
    }

    try {
      const formatted = data.map(row => {
        const originalValue = row[selectedColumn];
        const parsedValue = parseValue(originalValue);
        
        return {
          ...row,
          [newColumnName]: typeof parsedValue === 'object' 
            ? JSON.stringify(parsedValue, null, 2) 
            : parsedValue
        };
      });

      setFormattedData(formatted);
      toast.success(`已成功格式化 ${data.length} 行数据`);
    } catch (error) {
      toast.error(`格式化失败: ${error.message}`);
    }
  };

  const exportToExcel = () => {
    if (!formattedData) {
      toast.error('没有可导出的数据');
      return;
    }

    try {
      const worksheet = XLSX.utils.json_to_sheet(formattedData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Formatted Data');
      XLSX.writeFile(workbook, `formatted_${Date.now()}.xlsx`);
      toast.success('文件导出成功');
    } catch (error) {
      toast.error(`导出失败: ${error.message}`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'rgb(17, 24, 39)' }}>
            选择列
          </label>
          <Select value={selectedColumn} onValueChange={setSelectedColumn}>
            <SelectTrigger>
              <SelectValue placeholder="选择要格式化的列" />
            </SelectTrigger>
            <SelectContent>
              {columns.map(col => (
                <SelectItem key={col} value={col}>
                  {col}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-xs font-semibold mb-1.5 block" style={{ color: 'rgb(17, 24, 39)' }}>
            新列名称
          </label>
          <Input
            placeholder="输入新列名称"
            value={newColumnName}
            onChange={(e) => setNewColumnName(e.target.value)}
          />
        </div>

        <div className="flex items-end gap-2">
          <Button onClick={formatColumn} className="flex-1">
            格式化
          </Button>
          {formattedData && (
            <Button onClick={exportToExcel} variant="outline">
              <Download size={16} className="mr-1" />
              导出
            </Button>
          )}
        </div>
      </div>

      {formattedData && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-semibold" style={{ color: 'rgb(17, 24, 39)' }}>
              格式化结果预览 (前 5 行)
            </p>
            <span className="text-xs" style={{ color: 'rgba(17, 24, 39, 0.5)' }}>
              共 {formattedData.length} 行
            </span>
          </div>
          <div className="overflow-x-auto rounded-lg" style={{ 
            border: '1px solid rgba(17, 24, 39, 0.15)',
            maxHeight: '300px',
            overflowY: 'auto'
          }}>
            <table className="w-full text-xs">
              <thead style={{ 
                backgroundColor: 'rgb(249, 250, 251)',
                position: 'sticky',
                top: 0,
                zIndex: 1
              }}>
                <tr>
                  {Object.keys(formattedData[0]).map(key => (
                    <th 
                      key={key} 
                      className="px-3 py-2 text-left font-semibold"
                      style={{ 
                        color: 'rgb(17, 24, 39)',
                        borderBottom: '2px solid rgba(17, 24, 39, 0.15)',
                        backgroundColor: key === newColumnName ? 'rgb(219, 234, 254)' : 'rgb(249, 250, 251)'
                      }}
                    >
                      {key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {formattedData.slice(0, 5).map((row, idx) => (
                  <tr 
                    key={idx}
                    style={{ 
                      borderBottom: '1px solid rgba(17, 24, 39, 0.1)',
                      backgroundColor: idx % 2 === 0 ? 'white' : 'rgb(249, 250, 251)'
                    }}
                  >
                    {Object.entries(row).map(([key, value]) => (
                      <td 
                        key={key} 
                        className="px-3 py-2"
                        style={{ 
                          color: 'rgb(17, 24, 39)',
                          backgroundColor: key === newColumnName ? 'rgb(239, 246, 255)' : 'transparent'
                        }}
                      >
                        <div className="max-w-xs truncate" title={String(value)}>
                          {String(value)}
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ColumnFormatter;
