export interface CheckResult {
  type: 'error' | 'warning';
  category: 'prohibited' | 'evidence' | 'discrimination' | 'competitor' | 'hurtful' | 'style';
  start: number;
  end: number;
  message: string;
  suggestion?: string;
  matchedText: string;
}

// 禁止表現とその修正案
const PROHIBITED_EXPRESSIONS: [string | RegExp, string, string][] = [
  ['正直に', '禁止表現「正直に」', '削除するか別の表現に変更'],
  ['という', '禁止表現「〜という」', '削除するか直接的な表現に変更'],
  ['することができます', '禁止表現「〜することができます」', '「〜できます」に修正'],
  ['することができる', '禁止表現「〜することができる」', '「〜できる」に修正'],
  ['大切', '禁止表現「大切」', '「必要」に修正'],
  ['重要', '禁止表現「重要」', '「必要」に修正'],
  ['成功の鍵', '禁止表現「成功の鍵」', '「有効です」「必要です」に修正'],
  ['成功の秘訣', '禁止表現「成功の秘訣」', '「有効です」「必要です」に修正'],
  ['秘訣', '禁止表現「秘訣」', '「コツ」に修正'],
  [/鍵(?!盤|穴)/, '禁止表現「鍵」', '別の表現に修正'],
  ['カギ', '禁止表現「カギ」', '別の表現に修正'],
  [/を行う/, '禁止表現「〜を行う」', '「〜する」に修正'],
  [/を行い/, '禁止表現「〜を行い」', '「〜して」に修正'],
  ['行う', '禁止表現「行う」', '「する」に修正'],
  ['行い', '禁止表現「行い」', '「して」に修正'],
  ['珍しくありません', '禁止表現「珍しくありません」', '「多いです」に修正'],
  ['少なくありません', '禁止表現「少なくありません」', '「多いです」に修正'],
  ['欠かせません', '禁止表現「欠かせません」', '「必要です」に修正'],
  ['なりかねません', '禁止表現「なりかねません」', '別の表現に修正'],
  [/しやすい(?!です)/, '禁止表現「〜しやすい」', '別の表現に修正'],
  ['しやすく', '禁止表現「〜しやすく」', '別の表現に修正'],
  ['しばしば見られます', '禁止表現「しばしば見られます」', '「よくあります」に修正'],
  ['かもしれません', '禁止表現「かもしれません」', '断定的な表現に修正'],
  ['一人ひとり', '禁止表現「一人ひとり」', '別の表現に修正'],
  ['一つひとつ', '禁止表現「一つひとつ」', '別の表現に修正'],
  ['1人1人', '禁止表現「1人1人」', '別の表現に修正'],
  ['1つひとつ', '禁止表現「1つひとつ」', '別の表現に修正'],
  ['第一歩', '禁止表現「第一歩」', '別の表現に修正'],
  ['のです。', '禁止表現「のです。」', '「です。」「ます。」に修正'],
  ['なのです', '禁止表現「〜なのです」', '「〜です」「〜ます」に修正'],
  [/[^。]機会/, '禁止表現「機会」', '「チャンス」に修正'],
  ['なぜ', '禁止表現「なぜ」', '別の表現に修正'],
  ['どのように', '禁止表現「どのように」', '「〜する方法」に修正'],
  ['どのような', '禁止表現「どのような」', '別の表現に修正'],
  ['どうやって', '禁止表現「どうやって」', '別の表現に修正'],
  ['かどうか', '禁止表現「〜かどうか」', '別の表現に修正'],
  ['ぜひ', '禁止表現「ぜひ」', '削除'],
  ['多様', '禁止表現「多様」', '「多くの」に修正'],
  ['近道', '禁止表現「近道」', '別の表現に修正'],
  ['自身', '禁止表現「自身」', '別の表現に修正'],
  ['土台', '禁止表現「土台」', '別の表現に修正'],
  [/の点(?:は|です|にあります)/, '禁止表現「〜の点」', '「〜は」「〜です」に修正'],
  ['なのでしょうか', '禁止表現「〜なのでしょうか」', '別の表現に修正'],
  [/とても[^\s。、]/, '禁止表現「とても〜」', '削除するか別の表現に修正'],
  [/大幅な[^\s。、]/, '禁止表現「大幅な〜」', '削除するか別の表現に修正'],
  [/非常に[^\s。、]/, '禁止表現「非常に〜」', '削除するか別の表現に修正'],
  ['大きく', '禁止表現「大きく」', '削除するか別の表現に修正'],
  ['大きな', '禁止表現「大きな」', '削除するか別の表現に修正'],
  ['大きな武器', '禁止表現「大きな武器」', '別の表現に修正'],
  ['深く', '禁止表現「深く」', '削除するか別の表現に修正'],
  ['深い', '禁止表現「深い」', '削除するか別の表現に修正'],
  ['強力', '禁止表現「強力」', '削除するか別の表現に修正'],
  ['強力な武器', '禁止表現「強力な武器」', '別の表現に修正'],
  ['羅針盤', '禁止表現「羅針盤」', '別の表現に修正'],
  ['**', '禁止表現「**（アスタリスク）」', '太字記法を削除'],
  ['呈する', '禁止表現「呈する」', '「見せる」「伝える」に修正'],
  ['示唆', '禁止表現「示唆」', '別の表現に修正'],
  ['における', '禁止表現「における」', '「で」「の」に修正'],
  ['において', '禁止表現「において」', '「で」「の」に修正'],
  ['貢献', '禁止表現「貢献」', '「役立つ」に修正'],
  ['相まって', '禁止表現「相まって」', '「合わさり」「組み合わさり」に修正'],
  ['原動力', '禁止表現「原動力」', '「力」に修正'],
  ['常に', '禁止表現「常に」', '削除するか別の表現に修正'],
  ['機微', '禁止表現「機微」', '別の表現に修正'],
  ['軋轢', '禁止表現「軋轢」', '別の表現に修正'],
  ['最大限', '禁止表現「最大限」', '別の表現に修正'],
  ['土壌', '禁止表現「土壌」', '別の表現に修正'],
  ['要素', '禁止表現「要素」', '別の表現に修正'],
  ['最も', '禁止表現「最も」', '別の表現に修正'],
  ['推進力', '禁止表現「推進力」', '「力」に修正'],
  ['要する', '禁止表現「要する」', '「必要な」に修正'],
  ['歓迎', '禁止表現「歓迎」', '別の表現に修正'],
  [/より[^\s。、]/, '禁止表現「より〜」', '別の表現に修正'],
  ['方法を取る', '禁止表現「方法を取る」', '別の表現に修正'],
  ['担います', '禁止表現「担います」', '「担当します」に修正'],
  ['根本的に', '禁止表現「根本的に」', '別の表現に修正'],
  ['必要不可欠', '禁止表現「必要不可欠」', '「必要」に修正'],
  ['突き動かす', '禁止表現「突き動かす」', '「動かす」に修正'],
];

// 禁止漢字
const PROHIBITED_KANJI: [string, string][] = [
  ['持つ', 'もつ'],
  ['持って', 'もって'],
  ['分かる', 'わかる'],
  ['分かり', 'わかり'],
  ['分かって', 'わかって'],
  ['出来る', 'できる'],
  ['出来て', 'できて'],
  ['言う', 'いう'],
  ['言って', 'いって'],
  ['言った', 'いった'],
  ['通り', 'とおり'],
  ['様々', 'さまざま'],
  ['の時', 'のとき'],
  ['おそれ', '恐れ'],
  ['ほか', '他'],
  ['たとえば', '例えば'],
  ['下記', '以下'],
  ['一つ', '1つ'],
  ['か所', 'ヶ所'],
];

function findAllOccurrences(text: string, search: string | RegExp): { start: number; end: number; matched: string }[] {
  const results: { start: number; end: number; matched: string }[] = [];

  if (typeof search === 'string') {
    let pos = 0;
    while (pos < text.length) {
      const idx = text.indexOf(search, pos);
      if (idx === -1) break;
      results.push({ start: idx, end: idx + search.length, matched: search });
      pos = idx + 1;
    }
  } else {
    const regex = new RegExp(search.source, 'g' + (search.flags.replace('g', '')));
    let match;
    while ((match = regex.exec(text)) !== null) {
      results.push({ start: match.index, end: match.index + match[0].length, matched: match[0] });
      if (match.index === regex.lastIndex) regex.lastIndex++;
    }
  }

  return results;
}

export function checkProhibitedExpressions(text: string): CheckResult[] {
  const results: CheckResult[] = [];

  for (const [pattern, message, suggestion] of PROHIBITED_EXPRESSIONS) {
    const occurrences = findAllOccurrences(text, pattern);
    for (const occ of occurrences) {
      results.push({
        type: 'error',
        category: 'prohibited',
        start: occ.start,
        end: occ.end,
        message,
        suggestion,
        matchedText: occ.matched,
      });
    }
  }

  return results;
}

export function checkProhibitedKanji(text: string): CheckResult[] {
  const results: CheckResult[] = [];

  for (const [ng, ok] of PROHIBITED_KANJI) {
    const occurrences = findAllOccurrences(text, ng);
    for (const occ of occurrences) {
      results.push({
        type: 'error',
        category: 'prohibited',
        start: occ.start,
        end: occ.end,
        message: `使用禁止漢字「${ng}」`,
        suggestion: `「${ok}」に修正`,
        matchedText: occ.matched,
      });
    }
  }

  return results;
}

export function checkSentenceEndingRules(text: string): CheckResult[] {
  const results: CheckResult[] = [];
  const lines = text.split('\n');
  let offset = 0;

  // 許可された文末: です。 ます。 しょう。 ください。 ません。
  const allowedEndings = ['です。', 'ます。', 'しょう。', 'ください。', 'ません。'];

  const sentenceEndings: { ending: string; lineIndex: number; offset: number }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('#') || line.startsWith('-') || line.startsWith('|') || line.startsWith('<')) {
      offset += lines[i].length + 1;
      continue;
    }

    // 文末の「。」で終わる文をチェック
    if (line.endsWith('。')) {
      const matchedEnding = allowedEndings.find(e => line.endsWith(e));
      if (!matchedEnding) {
        const sentenceEnd = offset + lines[i].length;
        results.push({
          type: 'error',
          category: 'style',
          start: sentenceEnd - 2,
          end: sentenceEnd,
          message: '許可されていない文末表現です。「〜です。」「〜ます。」「〜しょう。」「〜ください。」「〜ません。」のいずれかを使用してください。',
          matchedText: line.slice(-5),
        });
      }

      if (matchedEnding) {
        sentenceEndings.push({ ending: matchedEnding, lineIndex: i, offset });
      }
    }

    offset += lines[i].length + 1;
  }

  // 同じ文末が3回以上連続するかチェック
  for (let i = 0; i < sentenceEndings.length - 2; i++) {
    const e1 = sentenceEndings[i];
    const e2 = sentenceEndings[i + 1];
    const e3 = sentenceEndings[i + 2];

    if (e1.ending === e2.ending && e2.ending === e3.ending) {
      const lineOffset = e3.offset;
      const lineText = lines[e3.lineIndex];
      results.push({
        type: 'error',
        category: 'style',
        start: lineOffset,
        end: lineOffset + lineText.length,
        message: `同じ文末表現「${e3.ending}」が3回以上連続しています。文末表現をバリエーション豊かにしてください。`,
        suggestion: '「〜です。」「〜ます。」「〜しょう。」「〜ください。」「〜ません。」を使い分けてください。',
        matchedText: lineText.trim(),
      });
    }
  }

  // 「〜しょう。」の連続・1文置き使用チェック
  for (let i = 0; i < sentenceEndings.length - 1; i++) {
    if (sentenceEndings[i].ending === 'しょう。' && sentenceEndings[i + 1].ending === 'しょう。') {
      const lineOffset = sentenceEndings[i + 1].offset;
      const lineText = lines[sentenceEndings[i + 1].lineIndex];
      results.push({
        type: 'error',
        category: 'style',
        start: lineOffset,
        end: lineOffset + lineText.length,
        message: '文末「〜しょう。」が連続しています。間に2文以上空けてください。',
        matchedText: lineText.trim(),
      });
    }
  }

  for (let i = 0; i < sentenceEndings.length - 2; i++) {
    if (
      sentenceEndings[i].ending === 'しょう。' &&
      sentenceEndings[i + 1].ending !== 'しょう。' &&
      sentenceEndings[i + 2].ending === 'しょう。'
    ) {
      const lineOffset = sentenceEndings[i + 2].offset;
      const lineText = lines[sentenceEndings[i + 2].lineIndex];
      results.push({
        type: 'error',
        category: 'style',
        start: lineOffset,
        end: lineOffset + lineText.length,
        message: '文末「〜しょう。」の使用間隔が短すぎます。間に2文以上空けてください。',
        matchedText: lineText.trim(),
      });
    }
  }

  return results;
}

export function checkSentenceLength(text: string): CheckResult[] {
  const results: CheckResult[] = [];
  const lines = text.split('\n');
  let offset = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && !trimmed.startsWith('-') && !trimmed.startsWith('|') && !trimmed.startsWith('<')) {
      // 句点で区切って各文をチェック
      const sentences = trimmed.split('。');
      let sentenceOffset = offset;
      for (const sentence of sentences) {
        if (sentence.length >= 80) {
          results.push({
            type: 'error',
            category: 'style',
            start: sentenceOffset,
            end: sentenceOffset + sentence.length,
            message: `一文が${sentence.length}文字あります。80文字未満にしてください。`,
            suggestion: '2文に分割してください。',
            matchedText: sentence.slice(0, 30) + '...',
          });
        }
        sentenceOffset += sentence.length + 1;
      }
    }
    offset += line.length + 1;
  }

  return results;
}

export function checkFullWidthHalfWidth(text: string): CheckResult[] {
  const results: CheckResult[] = [];

  // 全角数字チェック
  const fullWidthNumbers = /[０-９]/g;
  let match;
  while ((match = fullWidthNumbers.exec(text)) !== null) {
    results.push({
      type: 'error',
      category: 'style',
      start: match.index,
      end: match.index + 1,
      message: '全角数字が使われています。半角数字に修正してください。',
      suggestion: `「${match[0]}」→「${String.fromCharCode(match[0].charCodeAt(0) - 0xFEE0)}」`,
      matchedText: match[0],
    });
  }

  // 全角アルファベットチェック
  const fullWidthAlpha = /[Ａ-Ｚａ-ｚ]/g;
  while ((match = fullWidthAlpha.exec(text)) !== null) {
    results.push({
      type: 'error',
      category: 'style',
      start: match.index,
      end: match.index + 1,
      message: '全角アルファベットが使われています。半角に修正してください。',
      suggestion: `「${match[0]}」→「${String.fromCharCode(match[0].charCodeAt(0) - 0xFEE0)}」`,
      matchedText: match[0],
    });
  }

  // 半角「!」「?」チェック
  const halfWidthPunct = /[!?]/g;
  while ((match = halfWidthPunct.exec(text)) !== null) {
    const replacement = match[0] === '!' ? '！' : '？';
    results.push({
      type: 'error',
      category: 'style',
      start: match.index,
      end: match.index + 1,
      message: `半角「${match[0]}」が使われています。全角「${replacement}」に修正してください。`,
      suggestion: `「${match[0]}」→「${replacement}」`,
      matchedText: match[0],
    });
  }

  return results;
}

export function checkDemonstratives(text: string): CheckResult[] {
  const results: CheckResult[] = [];
  const demonstratives = [
    'これ', 'それ', 'あれ', 'どれ',
    'この', 'その', 'あの', 'どの',
    'こちら', 'そちら', 'あちら', 'どちら',
    'これら', 'それら', 'あれら', 'どれら',
    'こういった', 'そういった', 'どういった',
    'このような', 'そのような', 'あのような', 'どのような',
  ];

  for (const demo of demonstratives) {
    const occurrences = findAllOccurrences(text, demo);
    for (const occ of occurrences) {
      results.push({
        type: 'error',
        category: 'style',
        start: occ.start,
        end: occ.end,
        message: `指示語「${demo}」が使用されています。具体的な名詞に置き換えてください。`,
        suggestion: '指示語を具体的な名詞に置き換える',
        matchedText: occ.matched,
      });
    }
  }

  return results;
}

export function checkSingleWordComma(text: string): CheckResult[] {
  const results: CheckResult[] = [];
  // 文頭の「〇〇は、」「〇〇が、」パターン
  const pattern = /(?:^|\n)([^\s\n#\-|<]{1,4}[はがをにで]、)/g;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    const word = match[1];
    // 1単語+助詞+読点のパターンかチェック
    if (word.length <= 6) {
      const startIdx = match.index + (match[0].startsWith('\n') ? 1 : 0);
      results.push({
        type: 'error',
        category: 'style',
        start: startIdx,
        end: startIdx + word.length,
        message: '「1単語+助詞、」は禁止です。読点（、）を削除してください。',
        suggestion: `「${word}」→「${word.replace('、', '')}」`,
        matchedText: word,
      });
    }
  }

  return results;
}

export function checkParallelPunctuation(text: string): CheckResult[] {
  const results: CheckResult[] = [];
  // 並列表現で読点を使っているケースを検出（カタカナ・漢字の単語が「、」で並んでいる）
  const pattern = /([^\s。、]{2,10})、([^\s。、]{2,10})、([^\s。、]{2,10})/g;
  let match;
  while ((match = pattern.exec(text)) !== null) {
    // 3つの短い単語が読点で並んでいる場合
    const words = [match[1], match[2], match[3]];
    const allShort = words.every(w => w.length <= 8);
    if (allShort) {
      results.push({
        type: 'warning',
        category: 'style',
        start: match.index,
        end: match.index + match[0].length,
        message: '複数の単語を並列で並べる際は中黒（・）を使用してください。',
        suggestion: `「${match[0]}」→「${words.join('・')}」`,
        matchedText: match[0],
      });
    }
  }

  return results;
}

// すべてのルールベースチェックを実行
export function runAllRuleChecks(text: string): CheckResult[] {
  const allResults: CheckResult[] = [];

  allResults.push(...checkProhibitedExpressions(text));
  allResults.push(...checkProhibitedKanji(text));
  allResults.push(...checkSentenceEndingRules(text));
  allResults.push(...checkSentenceLength(text));
  allResults.push(...checkFullWidthHalfWidth(text));
  allResults.push(...checkDemonstratives(text));
  allResults.push(...checkSingleWordComma(text));
  allResults.push(...checkParallelPunctuation(text));

  // 重複除去（同じ位置の同じメッセージ）
  const unique = allResults.filter((item, index, self) =>
    index === self.findIndex(t => t.start === item.start && t.end === item.end && t.message === item.message)
  );

  return unique.sort((a, b) => a.start - b.start);
}
