import React, { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

const FileUploader = ({ onFileProcessed }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('');

  const processFile = (file) => {
    const fileExtension = file.name.split('.').pop().toLowerCase();
    
    if (fileExtension === 'csv') {
      Papa.parse(file, {
        header: true,
        complete: (results) => {
          if (results.data && results.data.length > 0) {
            onFileProcessed(results.data, Object.keys(results.data[0]));
            setFileName(file.name);
            toast.success('CSV 文件解析成功');
          }
        },
        error: (error) => {
          toast.error(`CSV 解析失败: ${error.message}`);
        }
      });
    } else if (['xlsx', 'xls'].includes(fileExtension)) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          const jsonData = XLSX.utils.sheet_to_json(firstSheet);
          
          if (jsonData && jsonData.length > 0) {
            onFileProcessed(jsonData, Object.keys(jsonData[0]));
            setFileName(file.name);
            toast.success('Excel 文件解析成功');
          }
        } catch (error) {
          toast.error(`Excel 解析失败: ${error.message}`);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      toast.error('不支持的文件格式，请上传 CSV 或 Excel 文件');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      processFile(file);
    }
  };

  const handleFileInput = (e) => {
    const file = e.target.files[0];
    if (file) {
      processFile(file);
    }
  };

  const clearFile = () => {
    setFileName('');
    onFileProcessed(null, []);
    toast.info('已清除文件');
  };

  return (
    <div className="space-y-2">
      {!fileName ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            isDragging 
              ? 'border-blue-500 bg-blue-50' 
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <Upload className="mx-auto mb-2" size={32} style={{ color: 'rgba(17, 24, 39, 0.5)' }} />
          <p className="text-sm mb-2" style={{ color: 'rgb(17, 24, 39)' }}>
            拖拽文件到此处或点击上传
          </p>
          <p className="text-xs mb-3" style={{ color: 'rgba(17, 24, 39, 0.5)' }}>
            支持 CSV、Excel (xlsx/xls) 格式
          </p>
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileInput}
            className="hidden"
            id="file-upload"
          />
          <label htmlFor="file-upload">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="cursor-pointer"
              asChild
            >
              <span>选择文件</span>
            </Button>
          </label>
        </div>
      ) : (
        <div className="flex items-center justify-between p-3 rounded-lg" style={{ 
          backgroundColor: 'rgb(249, 250, 251)',
          border: '1px solid rgba(17, 24, 39, 0.15)'
        }}>
          <span className="text-sm font-medium" style={{ color: 'rgb(17, 24, 39)' }}>
            {fileName}
          </span>
          <button
            onClick={clearFile}
            className="p-1 rounded hover:bg-gray-200 transition-colors"
          >
            <X size={16} style={{ color: 'rgb(17, 24, 39)' }} />
          </button>
        </div>
      )}
    </div>
  );
};

export default FileUploader;
