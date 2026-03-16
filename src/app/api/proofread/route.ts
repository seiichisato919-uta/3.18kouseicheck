import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { runAllRuleChecks, CheckResult } from '@/lib/rules';

export const maxDuration = 60;

interface AIIssue {
  text: string;
  type: 'evidence' | 'discrimination' | 'competitor' | 'hurtful';
  message: string;
}

async function runAIChecks(text: string, apiKey: string): Promise<CheckResult[]> {
  const client = new Anthropic({ apiKey });

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    messages: [
      {
        role: 'user',
        content: `あなたはWebライター向けの記事校正AIです。以下の記事テキストを分析し、次の4つの観点で問題のある箇所を特定してください。

## チェック観点

1. **evidence（エビデンス推奨）**: 統計データ、研究結果、公式情報などのエビデンスを引用した方が説得力が増す箇所
   - 数値や割合に言及しているがソースが不明な箇所
   - 「〜と言われています」「〜が多いです」など根拠が曖昧な箇所
   - 専門的な主張をしているが裏付けがない箇所

2. **discrimination（差別表現の可能性）**: 性別、年齢、人種、障害、職業などに関する差別的・偏見的な表現
   - ジェンダーバイアスのある表現
   - 年齢差別的な表現
   - 職業差別的な表現
   - 身体的特徴への偏見的な表現

3. **competitor（他社批判の可能性）**: 特定の企業、サービス、製品を批判・貶めている表現
   - 他社サービスを名指しで批判している箇所
   - 比較の際に他社を不当に低く評価している箇所
   - 特定企業のネガティブな情報を強調している箇所

4. **hurtful（傷つく表現の可能性）**: 読者が傷ついたり不快に感じる可能性のある表現
   - 読者を否定するような強い表現
   - 特定のグループを排除するような表現
   - 上から目線の見下した表現
   - 脅しや過度な不安を煽る表現

## 記事テキスト
${text}

## 出力形式
JSON配列で出力してください。問題がない場合は空配列[]を返してください。
各要素は以下の形式です：
\`\`\`json
[
  {
    "text": "問題のある箇所の原文テキスト（そのまま引用）",
    "type": "evidence | discrimination | competitor | hurtful",
    "message": "具体的な指摘内容"
  }
]
\`\`\`

重要：
- textフィールドには記事中の原文を正確に引用してください
- 過度に敏感にならず、本当に問題がある箇所のみ指摘してください
- JSON配列のみを出力し、それ以外のテキストは含めないでください`,
      },
    ],
  });

  const content = response.content[0];
  if (content.type !== 'text') return [];

  let aiIssues: AIIssue[] = [];
  try {
    const jsonStr = content.text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    aiIssues = JSON.parse(jsonStr);
  } catch {
    console.error('AI response parse error:', content.text);
    return [];
  }

  const results: CheckResult[] = [];

  for (const issue of aiIssues) {
    const idx = text.indexOf(issue.text);
    if (idx === -1) continue;

    const messageMap = {
      evidence: 'エビデンスの引用を検討してください',
      discrimination: '差別表現かもしれません。修正を検討してください。',
      competitor: '他社批判の可能性があります。修正を検討してください。',
      hurtful: '読んだ人が傷つく表現の可能性があります。修正を検討してください。',
    };

    results.push({
      type: 'warning',
      category: issue.type,
      start: idx,
      end: idx + issue.text.length,
      message: messageMap[issue.type] || issue.message,
      suggestion: issue.message,
      matchedText: issue.text,
    });
  }

  return results;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text, apiKey } = body;

    if (!text || typeof text !== 'string') {
      return NextResponse.json({ error: 'テキストが必要です' }, { status: 400 });
    }

    // ルールベースチェック
    const ruleResults = runAllRuleChecks(text);

    // AI チェック（APIキーがある場合のみ）
    let aiResults: CheckResult[] = [];
    if (apiKey) {
      try {
        aiResults = await runAIChecks(text, apiKey);
      } catch (error) {
        console.error('AI check error:', error);
      }
    }

    const allResults = [...ruleResults, ...aiResults].sort((a, b) => a.start - b.start);

    return NextResponse.json({ results: allResults });
  } catch (error) {
    console.error('Proofread API error:', error);
    return NextResponse.json({ error: '校正処理中にエラーが発生しました' }, { status: 500 });
  }
}
