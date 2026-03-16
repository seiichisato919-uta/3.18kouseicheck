'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

interface CheckResult {
  type: 'error' | 'warning';
  category: 'prohibited' | 'evidence' | 'discrimination' | 'competitor' | 'hurtful' | 'style';
  start: number;
  end: number;
  message: string;
  suggestion?: string;
  matchedText: string;
}

export default function ProofreadEditor() {
  const [text, setText] = useState('');
  const [results, setResults] = useState<CheckResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [selectedResult, setSelectedResult] = useState<CheckResult | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'error' | 'warning'>('all');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);

  const handleProofread = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setResults([]);
    setSelectedResult(null);

    try {
      const response = await fetch('/api/proofread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, apiKey: apiKey || undefined }),
      });

      const data = await response.json();
      if (data.error) {
        alert(data.error);
      } else {
        setResults(data.results);
      }
    } catch {
      alert('校正処理中にエラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  const createHighlightedHTML = useCallback(() => {
    if (!text || results.length === 0) return text;

    const sortedResults = [...results].sort((a, b) => a.start - b.start);

    // Merge overlapping ranges
    const segments: { start: number; end: number; type: 'error' | 'warning'; result: CheckResult }[] = [];
    for (const r of sortedResults) {
      if (r.start >= 0 && r.end <= text.length && r.start < r.end) {
        segments.push({ start: r.start, end: r.end, type: r.type, result: r });
      }
    }

    let html = '';
    let lastIndex = 0;

    for (const seg of segments) {
      if (seg.start < lastIndex) continue;

      // テキスト部分（マーカーなし）
      if (seg.start > lastIndex) {
        html += escapeHtml(text.slice(lastIndex, seg.start));
      }

      // マーカー付き部分
      const color = seg.type === 'error' ? 'bg-red-200' : 'bg-yellow-200';
      const markedText = escapeHtml(text.slice(seg.start, seg.end));
      html += `<mark class="${color} cursor-pointer rounded px-0.5 transition-all hover:opacity-80" data-index="${results.indexOf(seg.result)}">${markedText}</mark>`;

      lastIndex = seg.end;
    }

    if (lastIndex < text.length) {
      html += escapeHtml(text.slice(lastIndex));
    }

    return html;
  }, [text, results]);

  const escapeHtml = (str: string) => {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
      .replace(/\n/g, '<br>');
  };

  const handleHighlightClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'MARK') {
      const index = parseInt(target.getAttribute('data-index') || '-1');
      if (index >= 0 && index < results.length) {
        setSelectedResult(results[index]);
      }
    }
  };

  const syncScroll = () => {
    if (textareaRef.current && highlightRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop;
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [text]);

  const filteredResults = results.filter(r => {
    if (activeTab === 'all') return true;
    return r.type === activeTab;
  });

  const errorCount = results.filter(r => r.type === 'error').length;
  const warningCount = results.filter(r => r.type === 'warning').length;

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'prohibited': return '禁止表現';
      case 'evidence': return 'エビデンス';
      case 'discrimination': return '差別表現';
      case 'competitor': return '他社批判';
      case 'hurtful': return '傷つく表現';
      case 'style': return '文体ルール';
      default: return category;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'prohibited': return 'bg-red-100 text-red-700 border-red-300';
      case 'evidence': return 'bg-amber-100 text-amber-700 border-amber-300';
      case 'discrimination': return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'competitor': return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'hurtful': return 'bg-pink-100 text-pink-700 border-pink-300';
      case 'style': return 'bg-blue-100 text-blue-700 border-blue-300';
      default: return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                記事校正システム
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Webライター向け - 執筆ルールに基づく自動チェック
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowApiKey(!showApiKey)}
                className="text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg px-3 py-2 transition-colors"
              >
                API設定
              </button>
              <button
                onClick={handleProofread}
                disabled={loading || !text.trim()}
                className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    校正中...
                  </>
                ) : (
                  '校正する'
                )}
              </button>
            </div>
          </div>

          {/* API Key Input */}
          {showApiKey && (
            <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Anthropic API Key（AI分析機能に必要）
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-ant-..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                APIキーがない場合もルールベースの校正（禁止表現・文体チェック）は動作します。
                AI分析（差別表現・他社批判・傷つく表現・エビデンス推奨）にはAPIキーが必要です。
              </p>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Editor Area */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="border-b border-gray-200 px-4 py-3 flex items-center justify-between">
                <h2 className="font-medium text-gray-900">記事テキスト</h2>
                <span className="text-sm text-gray-500">{text.length} 文字</span>
              </div>

              {results.length > 0 ? (
                /* Highlighted view */
                <div className="relative">
                  <div
                    ref={highlightRef}
                    className="p-4 min-h-[500px] max-h-[700px] overflow-auto text-base leading-relaxed whitespace-pre-wrap break-words font-sans text-gray-900"
                    onClick={handleHighlightClick}
                    dangerouslySetInnerHTML={{ __html: createHighlightedHTML() }}
                  />
                  <button
                    onClick={() => { setResults([]); setSelectedResult(null); }}
                    className="absolute top-2 right-2 text-xs text-gray-500 hover:text-gray-700 bg-white border border-gray-300 rounded px-2 py-1"
                  >
                    編集に戻る
                  </button>
                </div>
              ) : (
                /* Textarea input */
                <textarea
                  ref={textareaRef}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onScroll={syncScroll}
                  placeholder="校正したい記事テキストをここに貼り付けてください..."
                  className="w-full p-4 min-h-[500px] text-base leading-relaxed resize-none border-0 focus:ring-0 focus:outline-none font-sans text-gray-900"
                />
              )}
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden sticky top-24">
              <div className="border-b border-gray-200 px-4 py-3">
                <h2 className="font-medium text-gray-900">校正結果</h2>
                {results.length > 0 && (
                  <div className="flex gap-3 mt-2">
                    <span className="text-sm">
                      <span className="inline-block w-3 h-3 bg-red-200 rounded mr-1" />
                      エラー: {errorCount}
                    </span>
                    <span className="text-sm">
                      <span className="inline-block w-3 h-3 bg-yellow-200 rounded mr-1" />
                      警告: {warningCount}
                    </span>
                  </div>
                )}
              </div>

              {/* Tabs */}
              {results.length > 0 && (
                <div className="flex border-b border-gray-200">
                  {(['all', 'error', 'warning'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`flex-1 text-sm py-2 font-medium transition-colors ${
                        activeTab === tab
                          ? 'text-blue-600 border-b-2 border-blue-600'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      {tab === 'all' ? `すべて (${results.length})` : tab === 'error' ? `エラー (${errorCount})` : `警告 (${warningCount})`}
                    </button>
                  ))}
                </div>
              )}

              <div className="max-h-[600px] overflow-auto">
                {results.length === 0 ? (
                  <div className="p-6 text-center text-gray-400">
                    {loading ? (
                      <div className="flex flex-col items-center gap-3">
                        <svg className="animate-spin h-8 w-8 text-blue-500" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <p className="text-sm">校正中...</p>
                      </div>
                    ) : (
                      <>
                        <svg className="mx-auto h-12 w-12 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-sm">テキストを入力して「校正する」をクリック</p>
                      </>
                    )}
                  </div>
                ) : filteredResults.length === 0 ? (
                  <div className="p-6 text-center text-gray-400">
                    <p className="text-sm">該当する項目はありません</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {filteredResults.map((result, idx) => (
                      <div
                        key={idx}
                        onClick={() => setSelectedResult(result)}
                        className={`p-3 cursor-pointer transition-colors hover:bg-gray-50 ${
                          selectedResult === result ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getCategoryColor(result.category)}`}>
                            {getCategoryLabel(result.category)}
                          </span>
                          <span className={`inline-block w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${result.type === 'error' ? 'bg-red-500' : 'bg-yellow-500'}`} />
                        </div>
                        <p className="text-sm text-gray-900 mt-1.5 font-medium">
                          {result.message}
                        </p>
                        <p className="text-xs text-gray-500 mt-1 break-all bg-gray-50 rounded px-2 py-1">
                          「{result.matchedText.length > 40 ? result.matchedText.slice(0, 40) + '...' : result.matchedText}」
                        </p>
                        {result.suggestion && (
                          <p className="text-xs text-green-700 mt-1 flex items-center gap-1">
                            <svg className="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                            修正案: {result.suggestion}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Selected Result Detail */}
        {selectedResult && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg p-4 z-50">
            <div className="max-w-7xl mx-auto flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getCategoryColor(selectedResult.category)}`}>
                    {getCategoryLabel(selectedResult.category)}
                  </span>
                  <span className={`text-xs font-medium ${selectedResult.type === 'error' ? 'text-red-600' : 'text-yellow-600'}`}>
                    {selectedResult.type === 'error' ? 'エラー' : '警告'}
                  </span>
                </div>
                <p className="text-sm font-medium text-gray-900">{selectedResult.message}</p>
                <p className="text-sm text-gray-600 mt-1">
                  該当箇所: 「<span className={selectedResult.type === 'error' ? 'text-red-600 font-medium' : 'text-yellow-600 font-medium'}>{selectedResult.matchedText.length > 80 ? selectedResult.matchedText.slice(0, 80) + '...' : selectedResult.matchedText}</span>」
                </p>
                {selectedResult.suggestion && (
                  <p className="text-sm text-green-700 mt-1 font-medium">
                    修正案: {selectedResult.suggestion}
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedResult(null)}
                className="text-gray-400 hover:text-gray-600 ml-4"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
