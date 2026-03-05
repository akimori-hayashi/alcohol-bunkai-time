'use client';

import { useState, useEffect, useCallback } from 'react';
import { DRINK_TYPES, calculate, type Gender, type CalculationInput, type CalculationResult } from './types';

interface FormState {
  gender: Gender;
  weight: string;
  drinkType: string;
  amount: string;
  abv: string;
}

const DEFAULT_FORM: FormState = {
  gender: 'male',
  weight: '',
  drinkType: 'ビール',
  amount: '350',
  abv: '5',
};

export default function Home() {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [explanation, setExplanation] = useState<string>('');
  const [loadingMode, setLoadingMode] = useState<'simple' | 'detailed' | null>(null);
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});

  // Load from URL params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const gender = params.get('gender') as Gender | null;
    const weight = params.get('weight');
    const drinkType = params.get('drinkType');
    const amount = params.get('amount');
    const abv = params.get('abv');

    if (gender || weight || drinkType || amount || abv) {
      const newForm: FormState = {
        gender: gender === 'female' ? 'female' : 'male',
        weight: weight || '',
        drinkType: drinkType || 'ビール',
        amount: amount || '350',
        abv: abv || '5',
      };
      setForm(newForm);
      if (gender && weight && drinkType && amount && abv) {
        const input: CalculationInput = {
          gender: gender === 'female' ? 'female' : 'male',
          weight: parseFloat(weight),
          drinkType: drinkType,
          amount: parseFloat(amount),
          abv: parseFloat(abv),
        };
        setResult(calculate(input));
      }
    }
  }, []);

  const handleDrinkTypeChange = (drinkType: string) => {
    const drink = DRINK_TYPES.find((d) => d.name === drinkType);
    setForm((prev) => ({
      ...prev,
      drinkType,
      amount: drink ? String(drink.defaultAmount) : prev.amount,
      abv: drink ? String(drink.defaultAbv) : prev.abv,
    }));
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormState, string>> = {};
    if (!form.weight || isNaN(parseFloat(form.weight)) || parseFloat(form.weight) <= 0) {
      newErrors.weight = '体重を正しく入力してください';
    }
    if (!form.amount || isNaN(parseFloat(form.amount)) || parseFloat(form.amount) <= 0) {
      newErrors.amount = '飲酒量を正しく入力してください';
    }
    if (!form.abv || isNaN(parseFloat(form.abv)) || parseFloat(form.abv) <= 0 || parseFloat(form.abv) > 100) {
      newErrors.abv = 'アルコール度数を正しく入力してください（0〜100）';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCalculate = () => {
    if (!validate()) return;
    setExplanation('');
    const input: CalculationInput = {
      gender: form.gender,
      weight: parseFloat(form.weight),
      drinkType: form.drinkType,
      amount: parseFloat(form.amount),
      abv: parseFloat(form.abv),
    };
    setResult(calculate(input));
  };

  const handleExplain = useCallback(
    async (mode: 'simple' | 'detailed') => {
      if (!result) return;
      setLoadingMode(mode);
      setExplanation('');
      try {
        const res = await fetch('/api/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode,
            gender: form.gender,
            weight: parseFloat(form.weight),
            drinkType: form.drinkType,
            amount: parseFloat(form.amount),
            abv: parseFloat(form.abv),
            pureAlcohol: result.pureAlcohol,
            peakBac: result.peakBac,
            decompositionTime: result.decompositionTime,
            drivingTime: result.drivingTime,
          }),
        });
        const data = await res.json();
        if (data.error) {
          setExplanation(`エラー: ${data.error}`);
        } else {
          setExplanation(data.explanation);
        }
      } catch {
        setExplanation('解説の取得中にエラーが発生しました。');
      } finally {
        setLoadingMode(null);
      }
    },
    [result, form]
  );

  const handleCopyUrl = () => {
    const params = new URLSearchParams({
      gender: form.gender,
      weight: form.weight,
      drinkType: encodeURIComponent(form.drinkType),
      amount: form.amount,
      abv: form.abv,
    });
    const url = `${window.location.origin}/?${params.toString()}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const formatTime = (hours: number): string => {
    if (hours === 0) return '0時間';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    if (m === 0) return `${h}時間`;
    if (h === 0) return `${m}分`;
    return `${h}時間${m}分`;
  };

  const getBacLevel = (bac: number): { label: string; color: string } => {
    if (bac < 0.02) return { label: '影響なし', color: 'text-green-600' };
    if (bac < 0.05) return { label: '軽度', color: 'text-yellow-600' };
    if (bac < 0.1) return { label: '中程度', color: 'text-orange-500' };
    if (bac < 0.15) return { label: '高度', color: 'text-red-500' };
    return { label: '危険', color: 'text-red-700' };
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">🍺 アルコール分解時間計算</h1>
          <p className="text-gray-500 text-sm">飲酒量からアルコール分解時間を計算します</p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">飲酒情報を入力</h2>

          {/* Gender */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">性別</label>
            <div className="flex gap-3">
              {(['male', 'female'] as Gender[]).map((g) => (
                <button
                  key={g}
                  onClick={() => setForm((p) => ({ ...p, gender: g }))}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    form.gender === g
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {g === 'male' ? '男性' : '女性'}
                </button>
              ))}
            </div>
          </div>

          {/* Weight */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">体重</label>
            <div className="relative">
              <input
                type="number"
                value={form.weight}
                onChange={(e) => setForm((p) => ({ ...p, weight: e.target.value }))}
                placeholder="60"
                className={`w-full px-4 py-2.5 rounded-xl border text-gray-800 ${
                  errors.weight ? 'border-red-400 bg-red-50' : 'border-gray-200 bg-gray-50'
                } focus:outline-none focus:ring-2 focus:ring-indigo-300`}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">kg</span>
            </div>
            {errors.weight && <p className="text-red-500 text-xs mt-1">{errors.weight}</p>}
          </div>

          {/* Drink Type */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">お酒の種類</label>
            <div className="grid grid-cols-4 gap-2">
              {DRINK_TYPES.map((drink) => (
                <button
                  key={drink.name}
                  onClick={() => handleDrinkTypeChange(drink.name)}
                  className={`py-2 px-1 rounded-xl text-xs font-medium transition-all ${
                    form.drinkType === drink.name
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {drink.name}
                </button>
              ))}
            </div>
          </div>

          {/* Amount and ABV */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">飲酒量</label>
              <div className="relative">
                <input
                  type="number"
                  value={form.amount}
                  onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="350"
                  className={`w-full px-4 py-2.5 rounded-xl border text-gray-800 ${
                    errors.amount ? 'border-red-400 bg-red-50' : 'border-gray-200 bg-gray-50'
                  } focus:outline-none focus:ring-2 focus:ring-indigo-300`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">ml</span>
              </div>
              {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">アルコール度数</label>
              <div className="relative">
                <input
                  type="number"
                  value={form.abv}
                  onChange={(e) => setForm((p) => ({ ...p, abv: e.target.value }))}
                  placeholder="5"
                  className={`w-full px-4 py-2.5 rounded-xl border text-gray-800 ${
                    errors.abv ? 'border-red-400 bg-red-50' : 'border-gray-200 bg-gray-50'
                  } focus:outline-none focus:ring-2 focus:ring-indigo-300`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">%</span>
              </div>
              {errors.abv && <p className="text-red-500 text-xs mt-1">{errors.abv}</p>}
            </div>
          </div>

          {/* Calculate Button */}
          <button
            onClick={handleCalculate}
            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95"
          >
            計算する
          </button>
        </div>

        {/* Results Card */}
        {result && (
          <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-700 mb-4">計算結果</h2>

            <div className="grid grid-cols-2 gap-4 mb-4">
              {/* Pure Alcohol */}
              <div className="bg-blue-50 rounded-xl p-4">
                <p className="text-xs text-blue-500 font-medium mb-1">純アルコール量</p>
                <p className="text-2xl font-bold text-blue-700">
                  {result.pureAlcohol}
                  <span className="text-sm font-normal ml-1">g</span>
                </p>
              </div>

              {/* Peak BAC */}
              <div className="bg-purple-50 rounded-xl p-4">
                <p className="text-xs text-purple-500 font-medium mb-1">血中アルコール濃度（ピーク）</p>
                <p className={`text-2xl font-bold ${getBacLevel(result.peakBac).color}`}>
                  {result.peakBac}
                  <span className="text-sm font-normal ml-1">%</span>
                </p>
                <p className={`text-xs mt-1 ${getBacLevel(result.peakBac).color}`}>
                  {getBacLevel(result.peakBac).label}
                </p>
              </div>

              {/* Decomposition Time */}
              <div className="bg-orange-50 rounded-xl p-4">
                <p className="text-xs text-orange-500 font-medium mb-1">分解完了まで</p>
                <p className="text-2xl font-bold text-orange-700">{formatTime(result.decompositionTime)}</p>
              </div>

              {/* Driving Time */}
              <div className={`rounded-xl p-4 ${result.canDrive ? 'bg-green-50' : 'bg-red-50'}`}>
                <p className={`text-xs font-medium mb-1 ${result.canDrive ? 'text-green-500' : 'text-red-500'}`}>
                  運転可能まで
                </p>
                <p className={`text-2xl font-bold ${result.canDrive ? 'text-green-700' : 'text-red-700'}`}>
                  {result.canDrive ? '今すぐ可' : formatTime(result.drivingTime)}
                </p>
              </div>
            </div>

            {/* Warning */}
            <div
              className={`rounded-xl p-3 mb-4 ${
                result.canDrive ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
              }`}
            >
              <p className={`text-sm font-medium ${result.canDrive ? 'text-green-700' : 'text-red-700'}`}>
                {result.canDrive
                  ? '✅ 現在の状態では運転可能な範囲内ですが、個人差があります。'
                  : `⚠️ 飲酒運転は厳禁です。約${formatTime(result.drivingTime)}後が目安ですが、個人差があります。`}
              </p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 mb-4">
              <p className="text-xs text-yellow-700">
                ⚠️ <strong>注意事項：</strong>
                この計算はあくまでも目安です。個人差、飲酒速度、食事の有無などにより実際の数値は異なります。
                飲酒後は必ず時間をおき、体調を確認してから運転してください。判断に迷う場合は運転を控えてください。
              </p>
            </div>

            {/* AI Explanation Buttons */}
            <div className="flex gap-3 mb-4">
              <button
                onClick={() => handleExplain('simple')}
                disabled={loadingMode !== null}
                className="flex-1 py-2.5 bg-teal-500 hover:bg-teal-600 disabled:bg-teal-300 text-white text-sm font-medium rounded-xl transition-all"
              >
                {loadingMode === 'simple' ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    解説中...
                  </span>
                ) : (
                  '💬 簡易解説'
                )}
              </button>
              <button
                onClick={() => handleExplain('detailed')}
                disabled={loadingMode !== null}
                className="flex-1 py-2.5 bg-violet-500 hover:bg-violet-600 disabled:bg-violet-300 text-white text-sm font-medium rounded-xl transition-all"
              >
                {loadingMode === 'detailed' ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    解説中...
                  </span>
                ) : (
                  '📚 詳細解説'
                )}
              </button>
            </div>

            {/* AI Explanation Output */}
            {explanation && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-4">
                <p className="text-xs text-gray-400 font-medium mb-2">AI解説</p>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{explanation}</p>
              </div>
            )}

            {/* Share URL */}
            <button
              onClick={handleCopyUrl}
              className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-xl transition-all flex items-center justify-center gap-2"
            >
              {copied ? <>✅ URLをコピーしました！</> : <>🔗 計算結果のURLをコピー</>}
            </button>
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 mt-4">
          この計算結果は参考値です。実際の体への影響には個人差があります。
        </p>
      </div>
    </main>
  );
}
