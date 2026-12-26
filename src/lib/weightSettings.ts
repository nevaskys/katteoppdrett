export interface WeightSettings {
  normalPercent: number; followPercent: number; normalGrams: number; followGrams: number;
  criticalLossPercent: number; siblingLowerPercent: number; reminderHours: number; reminders: boolean;
}
export const DEFAULT_WEIGHT_SETTINGS: WeightSettings = {normalPercent:5,followPercent:3,normalGrams:10,followGrams:5,criticalLossPercent:10,siblingLowerPercent:25,reminderHours:24,reminders:false};
export function normalizeWeightSettings(raw: unknown): WeightSettings {
  const s={...DEFAULT_WEIGHT_SETTINGS};
  if (!raw || typeof raw!=='object' || Array.isArray(raw)) return s;
  for (const key of Object.keys(s) as (keyof WeightSettings)[]) {
    const value=(raw as Record<string,unknown>)[key];
    if (key==='reminders') {if (typeof value==='boolean') s.reminders=value;}
    else if (typeof value==='number' && Number.isFinite(value) && value>0 && value<= (key==='reminderHours'?168:100)) s[key]=value;
  }
  if (s.followPercent>=s.normalPercent) s.followPercent=DEFAULT_WEIGHT_SETTINGS.followPercent < s.normalPercent ? DEFAULT_WEIGHT_SETTINGS.followPercent : s.normalPercent/2;
  if (s.followGrams>=s.normalGrams) s.followGrams=DEFAULT_WEIGHT_SETTINGS.followGrams < s.normalGrams ? DEFAULT_WEIGHT_SETTINGS.followGrams : s.normalGrams/2;
  return s;
}
export type WeightStatus='green'|'yellow'|'orange'|'red'|'critical';
export const WEIGHT_STATUS_LABEL: Record<WeightStatus,string>={green:'🟢 Normal',yellow:'🟡 Følg med',orange:'🟠 Krever oppfølging',red:'🔴 Vektvarsel',critical:'🚨 Kritisk varsel'};
export function classifyDailyWeight(grams:number,percent:number,ageDays:number|null,settings=DEFAULT_WEIGHT_SETTINGS):WeightStatus|null {
  if (percent<=-settings.criticalLossPercent) return 'critical';
  if (grams<=0) return 'red';
  if (ageDays===null || ageDays<0 || ageDays>=29) return null;
  const value=ageDays<8?percent:grams;
  const normal=ageDays<8?settings.normalPercent:settings.normalGrams;
  const follow=ageDays<8?settings.followPercent:settings.followGrams;
  return value>=normal?'green':value>=follow?'yellow':'orange';
}

export interface WeightContext { settings: WeightSettings; birthTimes: Record<string,string> }
