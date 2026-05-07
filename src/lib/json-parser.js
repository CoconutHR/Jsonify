/**
 * JSON 解析工具函数
 * 提供递归解析和自动修复能力
 */

/**
 * 尝试修复常见的 JSON 格式问题
 * @param {string} jsonStr - 需要修复的 JSON 字符串
 * @returns {string} 修复后的字符串
 */
export const tryFixJson = (jsonStr) => {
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

/**
 * 递归解析值，支持多层嵌套的 JSON 字符串
 * @param {*} value - 需要解析的值
 * @param {number} depth - 当前递归深度
 * @returns {*} 解析后的值
 */
export const parseValue = (value, depth = 0) => {
  // 防止无限递归
  if (depth > 10) return value;

  // 如果不是字符串，递归处理对象/数组的内部值
  if (typeof value !== 'string') {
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
      return parseValue(parsed, depth + 1);
    } catch {
      // 如果解析失败，尝试修复后再解析
      try {
        const fixed = tryFixJson(trimmed);
        const parsed = JSON.parse(fixed);
        return parseValue(parsed, depth + 1);
      } catch {
        // 解析失败，返回原始字符串
      }
    }
  }

  return value;
};

/**
 * 从 JSON.parse 的错误信息中提取位置信息，并计算行号和列号
 * @param {string} errorMessage - 错误信息
 * @param {string} jsonText - 原始 JSON 文本
 * @returns {{ position: number|null, line: number|null, column: number|null }}
 */
const extractErrorPosition = (errorMessage, jsonText) => {
  // 不同浏览器引擎的错误格式：
  // V8 (Chrome/Node): "... at position 42" 或 "... at position 42 (line 3 column 5)"
  // SpiderMonkey (Firefox): "... at line 3 column 5"
  // JavaScriptCore (Safari): "... at character 42"

  let position = null;
  let line = null;
  let column = null;

  // 尝试从 V8 格式中提取（带 line/column）
  const v8DetailMatch = errorMessage.match(/at position (\d+) \(line (\d+) column (\d+)\)/);
  if (v8DetailMatch) {
    position = parseInt(v8DetailMatch[1], 10);
    line = parseInt(v8DetailMatch[2], 10);
    column = parseInt(v8DetailMatch[3], 10);
    return { position, line, column };
  }

  // 尝试从 V8 格式中提取（仅 position）
  const v8Match = errorMessage.match(/at position (\d+)/);
  if (v8Match) {
    position = parseInt(v8Match[1], 10);
  }

  // 尝试从 SpiderMonkey 格式中提取
  const ffMatch = errorMessage.match(/at line (\d+) column (\d+)/);
  if (ffMatch) {
    line = parseInt(ffMatch[1], 10);
    column = parseInt(ffMatch[2], 10);
    return { position, line, column };
  }

  // 尝试从 JavaScriptCore 格式中提取
  const safariMatch = errorMessage.match(/at character (\d+)/);
  if (safariMatch) {
    position = parseInt(safariMatch[1], 10);
  }

  // 如果有 position 但没有 line/column，通过文本计算
  if (position !== null && line === null && jsonText) {
    const textBeforeError = jsonText.substring(0, position);
    const lines = textBeforeError.split('\n');
    line = lines.length;
    column = lines[lines.length - 1].length + 1;
  }

  return { position, line, column };
};

/**
 * 格式化错误信息，添加行号列号提示
 * @param {Error} error - 原始错误
 * @param {string} jsonText - 原始 JSON 文本
 * @returns {string} 格式化后的错误信息
 */
const formatErrorMessage = (error, jsonText) => {
  const { line, column } = extractErrorPosition(error.message, jsonText);

  let msg = error.message;
  // 如果成功提取到了位置信息，附加友好的提示
  if (line !== null && column !== null) {
    msg += ` (第 ${line} 行，第 ${column} 列)`;
  }

  return msg;
};

/**
 * 格式化 JSON 文本，返回解析结果
 * @param {string} jsonText - 原始 JSON 文本
 * @returns {{ data: object|null, error: string, warning: string }}
 */
export const formatJsonText = (jsonText) => {
  if (!jsonText || !jsonText.trim()) {
    return { data: null, error: '', warning: '' };
  }

  const jsonToParse = jsonText.trim();

  try {
    // 首先尝试直接解析
    const parsed = JSON.parse(jsonToParse);
    const formatted = {};

    Object.keys(parsed).forEach(key => {
      formatted[key] = parseValue(parsed[key]);
    });

    return { data: formatted, error: '', warning: '' };
  } catch (firstError) {
    // 如果直接解析失败，尝试修复后再解析
    try {
      const fixedJson = tryFixJson(jsonToParse);
      const parsed = JSON.parse(fixedJson);
      const formatted = {};

      Object.keys(parsed).forEach(key => {
        formatted[key] = parseValue(parsed[key]);
      });

      return {
        data: formatted,
        error: '',
        warning: '检测到 JSON 格式问题，已自动修复并解析。建议检查原始数据格式。',
      };
    } catch (secondError) {
      const firstMsg = formatErrorMessage(firstError, jsonToParse);
      const secondMsg = formatErrorMessage(secondError, tryFixJson(jsonToParse));
      return {
        data: null,
        error: `JSON 解析失败: ${firstMsg}。自动修复后仍无法解析: ${secondMsg}`,
        warning: '',
      };
    }
  }
};

/**
 * 递归将对象/数组中所有字符串值的字面量转义序列替换为真实字符
 * @param {*} val - 需要处理的值
 * @returns {*} 处理后的值
 */
export const unescapeStrings = (val) => {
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
