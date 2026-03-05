import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { mode, gender, weight, drinkType, amount, abv, pureAlcohol, peakBac, decompositionTime, drivingTime } = body;

    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
    }

    const isSimple = mode === 'simple';
    const model = isSimple ? 'claude-haiku-4-5-20251001' : 'claude-sonnet-4-5-20250929';
    const maxLength = isSimple ? '100〜150文字程度' : '最大400文字程度';

    const genderLabel = gender === 'male' ? '男性' : '女性';

    const prompt = isSimple
      ? `以下の飲酒情報について、${maxLength}で簡潔に解説してください。医療的アドバイスは避け、計算結果の意味を分かりやすく説明してください。

【飲酒情報】
- 性別: ${genderLabel}
- 体重: ${weight}kg
- お酒の種類: ${drinkType}
- 飲酒量: ${amount}ml（アルコール度数${abv}%）

【計算結果】
- 純アルコール量: ${pureAlcohol}g
- 血中アルコール濃度ピーク: ${peakBac}%
- 分解時間: 約${decompositionTime}時間
- 運転可能まで: 約${drivingTime}時間

結果の意味を${maxLength}で説明してください。`
      : `以下の飲酒情報について、${maxLength}で詳しく解説してください。健康への影響、注意点、アドバイスを含めてください。

【飲酒情報】
- 性別: ${genderLabel}
- 体重: ${weight}kg
- お酒の種類: ${drinkType}
- 飲酒量: ${amount}ml（アルコール度数${abv}%）

【計算結果】
- 純アルコール量: ${pureAlcohol}g
- 血中アルコール濃度ピーク: ${peakBac}%
- 分解時間: 約${decompositionTime}時間
- 運転可能まで: 約${drivingTime}時間

健康への影響や注意点を含め、${maxLength}で詳しく解説してください。`;

    const message = await anthropic.messages.create({
      model,
      max_tokens: 700,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    const content = message.content[0];
    if (content.type !== 'text') {
      return NextResponse.json({ error: 'Unexpected response type' }, { status: 500 });
    }

    return NextResponse.json({ explanation: content.text });
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ error: '解説の取得に失敗しました。しばらく後でお試しください。' }, { status: 500 });
  }
}
