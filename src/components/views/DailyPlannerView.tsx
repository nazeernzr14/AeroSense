import React, { useState } from 'react';
import {
  CalendarClock,
  Check,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { PlanItem } from '../../types';
import { getAqiCategory, getDisplayAqi } from '../../utils/aqi';

export function DailyPlannerView() {
  const {
    aqiData,
    aqiScale,
    dailyPlan,
    planInputs,
    setPlanInputs,
    planLoading,
    planError,
    generateDailyPlan,
    updatePlanItems,
  } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<PlanItem | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await generateDailyPlan(planInputs);
  };

  const toggleCompleted = (id: string) => {
    if (!dailyPlan) return;
    const next = dailyPlan.items.map((item) =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    void updatePlanItems(next);
  };

  const startEdit = (item: PlanItem) => {
    setEditingId(item.id);
    setEditDraft({ ...item });
  };

  const saveEdit = () => {
    if (!dailyPlan || !editDraft) return;
    const next = dailyPlan.items.map((item) =>
      item.id === editDraft.id ? editDraft : item
    );
    void updatePlanItems(next);
    setEditingId(null);
    setEditDraft(null);
  };

  const deleteSlot = (id: string) => {
    if (!dailyPlan) return;
    void updatePlanItems(dailyPlan.items.filter((i) => i.id !== id));
  };

  const addCustomSlot = () => {
    if (!dailyPlan) return;
    const newItem: PlanItem = {
      id: `custom-${Date.now()}`,
      time: '06:00 PM',
      activity: 'Check updated evening AQI before stepping out',
      reasoning: 'Evening cooling can increase ground-level PM2.5 rapidly after sunset.',
      alternative: 'Indoor stretching or light reading with air purifier running.',
      exposureConsideration: 'Check live monitor before deciding on outdoor errands.',
      aqiWindow: 'Check live AQI',
      completed: false,
    };
    void updatePlanItems([...dailyPlan.items, newItem]);
    startEdit(newItem);
  };

  const forecastStrip = (aqiData?.hourly || []).filter((h) => h.isForecast).slice(0, 8);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display tracking-tight">
          AI Smart Daily Planner
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
          Build an editable schedule grounded in today’s actual hourly AQI forecast—never assuming a fixed hour is automatically safe.
        </p>
      </div>

      {/* Forecast Strip Preview */}
      {forecastStrip.length > 0 && (
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>
              Upcoming hourly forecast used by Planner · {aqiData?.locationName}
            </span>
            <span>{aqiData?.isDemo ? 'Sample Demo Data' : 'Live Open-Meteo Forecast'}</span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {forecastStrip.map((pt, i) => {
              const val = aqiScale === 'india' ? pt.indiaAqi : pt.usAqi;
              const cat = getAqiCategory(val, aqiScale);
              return (
                <div
                  key={`${pt.time}-${i}`}
                  className="p-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-[#FAFBF9] dark:bg-[#0D1110] text-center space-y-0.5"
                >
                  <p className="text-[11px] font-tabular text-neutral-500">{pt.label}</p>
                  <p className="text-base font-bold font-tabular">{val}</p>
                  <p className={`text-[10px] font-medium truncate ${cat.textClass}`}>
                    {cat.shortLabel}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Preferences Input Form */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-4"
        >
          <h2 className="text-base font-semibold font-display">Your Routine Inputs</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Wake-up Time
              </label>
              <input
                type="time"
                value={planInputs.wakeUpTime}
                onChange={(e) =>
                  setPlanInputs((p) => ({ ...p, wakeUpTime: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm font-tabular rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Outdoor Target (min)
              </label>
              <input
                type="number"
                min={0}
                max={360}
                value={planInputs.outdoorMinutes}
                onChange={(e) =>
                  setPlanInputs((p) => ({ ...p, outdoorMinutes: Number(e.target.value) }))
                }
                className="w-full px-3 py-2 text-sm font-tabular rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              College / Work Schedule
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={planInputs.workSchedule}
              onChange={(e) =>
                setPlanInputs((p) => ({ ...p, workSchedule: e.target.value }))
              }
              placeholder="e.g., 9:00 AM – 5:30 PM at campus/office"
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Exercise Preferences
            </label>
            <input
              type="text"
              maxLength={100}
              value={planInputs.exercisePreference}
              onChange={(e) =>
                setPlanInputs((p) => ({ ...p, exercisePreference: e.target.value }))
              }
              placeholder="e.g., 30-min jog, yoga, gym"
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Travel / Commute Preference
            </label>
            <input
              type="text"
              maxLength={100}
              value={planInputs.travelPreference}
              onChange={(e) =>
                setPlanInputs((p) => ({ ...p, travelPreference: e.target.value }))
              }
              placeholder="e.g., Metro, bus, carpool, walking"
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Additional Daily Routine Notes
            </label>
            <textarea
              rows={3}
              maxLength={400}
              value={planInputs.routineNotes}
              onChange={(e) =>
                setPlanInputs((p) => ({ ...p, routineNotes: e.target.value }))
              }
              placeholder="School pickup, grocery errands, dog walk, etc."
              className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#FAFBF9] dark:bg-[#0D1110] focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {planError && (
            <div className="p-3 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
              {planError}
            </div>
          )}

          <button
            type="submit"
            disabled={planLoading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#14532D] hover:bg-[#166534] dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-60"
          >
            {planLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Air-Safe Plan...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                {dailyPlan ? 'Regenerate Daily Plan' : 'Generate Daily Plan'}
              </>
            )}
          </button>
        </form>

        {/* Generated Timeline */}
        <div className="lg:col-span-8 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#151B19] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-100 dark:border-neutral-800">
            <div>
              <h2 className="text-base font-semibold font-display">
                Personalized Schedule
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {dailyPlan
                  ? `${dailyPlan.locationName} · Generated at AQI ${dailyPlan.aqiAtGeneration} · ${dailyPlan.items.length} time slots`
                  : 'Submit your routine preferences to generate today’s schedule'}
              </p>
            </div>
            {dailyPlan && (
              <button
                type="button"
                onClick={addCustomSlot}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Slot
              </button>
            )}
          </div>

          {planLoading ? (
            <div className="space-y-4 py-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="p-4 rounded-xl border border-neutral-100 dark:border-neutral-800 space-y-2 animate-pulse"
                >
                  <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded w-1/3" />
                  <div className="h-3 bg-neutral-100 dark:bg-neutral-800/60 rounded w-full" />
                  <div className="h-3 bg-neutral-100 dark:bg-neutral-800/60 rounded w-4/5" />
                </div>
              ))}
            </div>
          ) : !dailyPlan || dailyPlan.items.length === 0 ? (
            <div className="py-12 text-center space-y-3 max-w-md mx-auto">
              <CalendarClock className="w-10 h-10 text-emerald-700 dark:text-emerald-400 mx-auto" />
              <h3 className="text-base font-semibold font-display">
                No schedule generated for today yet
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Click <strong>Generate Daily Plan</strong> to match your commute, classes, and exercise against today’s hourly PM2.5 dispersion forecast.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {dailyPlan.summary && (
                <div className="p-4 rounded-lg bg-[#FAFBF9] dark:bg-[#0D1110] border border-neutral-200 dark:border-neutral-800 text-xs sm:text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed">
                  {dailyPlan.summary}
                </div>
              )}

              <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {dailyPlan.items.map((item) => {
                  const isEditing = editingId === item.id && editDraft;
                  return (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                      {isEditing ? (
                        <div className="space-y-3 p-4 rounded-xl bg-[#FAFBF9] dark:bg-[#0D1110] border border-emerald-600/50">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <input
                              type="text"
                              value={editDraft.time}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, time: e.target.value })
                              }
                              className="px-3 py-1.5 text-xs font-tabular rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#151B19]"
                            />
                            <input
                              type="text"
                              value={editDraft.activity}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, activity: e.target.value })
                              }
                              className="sm:col-span-2 px-3 py-1.5 text-sm font-medium rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#151B19]"
                            />
                          </div>
                          <textarea
                            rows={2}
                            value={editDraft.reasoning}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, reasoning: e.target.value })
                            }
                            className="w-full px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#151B19]"
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={editDraft.alternative}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, alternative: e.target.value })
                              }
                              placeholder="Alternative activity"
                              className="px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#151B19]"
                            />
                            <input
                              type="text"
                              value={editDraft.exposureConsideration}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  exposureConsideration: e.target.value,
                                })
                              }
                              placeholder="Exposure consideration"
                              className="px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#151B19]"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setEditDraft(null);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-neutral-600 dark:text-neutral-300"
                            >
                              <X className="w-3.5 h-3.5" /> Cancel
                            </button>
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#14532D] dark:bg-emerald-600 rounded-md"
                            >
                              <Save className="w-3.5 h-3.5" /> Save Changes
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-4">
                          <button
                            type="button"
                            onClick={() => toggleCompleted(item.id)}
                            aria-label={`Mark ${item.activity} completed`}
                            className={`mt-1 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              item.completed
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-neutral-300 dark:border-neutral-600 hover:border-emerald-600'
                            }`}
                          >
                            {item.completed && <Check className="w-3.5 h-3.5" />}
                          </button>

                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div className="flex flex-wrap items-baseline gap-2.5">
                                <span className="text-xs font-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                                  {item.time}
                                </span>
                                <h3
                                  className={`text-sm font-semibold font-display ${
                                    item.completed
                                      ? 'line-through text-neutral-400'
                                      : 'text-[#111814] dark:text-white'
                                  }`}
                                >
                                  {item.activity}
                                </h3>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-tabular text-neutral-500 dark:text-neutral-400">
                                  {item.aqiWindow}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => startEdit(item)}
                                  className="p-1 text-neutral-400 hover:text-neutral-800 dark:hover:text-white"
                                  aria-label="Edit slot"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteSlot(item.id)}
                                  className="p-1 text-neutral-400 hover:text-red-600"
                                  aria-label="Delete slot"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                              <strong className="text-neutral-800 dark:text-neutral-100">Why:</strong>{' '}
                              {item.reasoning}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                              <div className="text-neutral-600 dark:text-neutral-400">
                                <span className="font-medium text-neutral-800 dark:text-neutral-200">
                                  Safer alternative:{' '}
                                </span>
                                {item.alternative}
                              </div>
                              <div className="text-neutral-600 dark:text-neutral-400">
                                <span className="font-medium text-neutral-800 dark:text-neutral-200">
                                  Exposure note:{' '}
                                </span>
                                {item.exposureConsideration}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
