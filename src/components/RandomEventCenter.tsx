import React, { useState } from 'react';
import { Calendar, CloudRain, Compass, Gift, Sparkles, Star, Wand2 } from 'lucide-react';
import { EGG_CONFIGS, EVENT_TEMPLATES } from '../../shared/economy';
import { formatDurationCompact } from '../../shared/petHelpers';
import { EventType, PlayerFarmState } from '../../shared/types';
import { EggArtwork } from './ArtAssets';

interface RandomEventCenterProps {
  state: PlayerFarmState;
  nowMs: number;
  busy: boolean;
  onEventProgress: (eventId: string) => Promise<void>;
  onEventClaim: (eventId: string) => Promise<void>;
  onSpawnEvent: () => Promise<void>;
  onGenerateAiLore: (eventId: string) => Promise<string | null>;
}

const ALL_EVENT_TYPES = Object.keys(EVENT_TEMPLATES) as EventType[];

export const RandomEventCenter: React.FC<RandomEventCenterProps> = ({
  state,
  nowMs,
  busy,
  onEventProgress,
  onEventClaim,
  onSpawnEvent,
  onGenerateAiLore,
}) => {
  const [aiLoadingId, setAiLoadingId] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const handleGenerateLore = async (eventId: string) => {
    setAiError(null);
    setAiLoadingId(eventId);
    const err = await onGenerateAiLore(eventId);
    if (err) setAiError(err);
    setAiLoadingId(null);
  };

  const activeOrPendingCount = state.events.filter(
    (e) => e.status === 'active' || e.status === 'upcoming'
  ).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-medium text-[#6B5F52]">
            Server-Timed Valley Happenings · AI Storyteller Chronicle
          </p>
          <h1 className="font-display text-3xl font-bold text-[#2B2620]">
            Random Event Center
          </h1>
          <p className="text-sm text-[#5A5045]">
            Complete timed objectives during Meteor Showers, Golden Egg Hunts, and Caravan visits to earn Event Eggs and Sun Drops.
          </p>
        </div>
        <button
          type="button"
          disabled={busy || activeOrPendingCount >= 4}
          onClick={onSpawnEvent}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-2 shrink-0"
        >
          <Compass className="w-4 h-4" />
          <span>Scout New Event ({activeOrPendingCount}/4)</span>
        </button>
      </section>

      {aiError && (
        <div
          role="alert"
          className="rounded-xl border border-[#E5B4AA] bg-[#FDF1EE] px-4 py-3 text-sm text-[#8F3524] flex items-center justify-between gap-3"
        >
          <span>{aiError}</span>
          <button
            type="button"
            onClick={() => setAiError(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Active & Recent Events */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {state.events.map((ev) => {
          const isUpcoming = ev.status === 'upcoming';
          const isActive = ev.status === 'active';
          const isCompleted = ev.status === 'completed';
          const isExpired = ev.status === 'expired';
          const remainingSec = Math.max(0, Math.ceil((ev.endTimestamp - nowMs) / 1000));
          const startsInSec = Math.max(0, Math.ceil((ev.startTimestamp - nowMs) / 1000));
          const pct = Math.min(
            100,
            Math.round((ev.currentProgress / ev.targetProgress) * 100)
          );

          return (
            <div
              key={ev.id}
              className={`rounded-2xl border p-6 flex flex-col justify-between gap-4 ${
                isCompleted && !ev.rewardClaimed
                  ? 'bg-[#FFF9E8] border-[#DFB958]'
                  : 'bg-[#FFFDF9] border-[#E2D6C1]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#5A5045] flex items-center gap-1.5">
                    {ev.type === 'meteor_shower' ? (
                      <Star className="w-3.5 h-3.5 text-[#8E52C9]" />
                    ) : ev.type === 'lucky_rain' ? (
                      <CloudRain className="w-3.5 h-3.5 text-[#4485CC]" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-[#D99B16]" />
                    )}
                    <span className="capitalize">{ev.status}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.spawnCondition}</span>
                    {ev.aiGenerated && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#673196]">AI Chronicled</span>
                      </>
                    )}
                  </span>

                  <span className="font-mono font-semibold tabular-nums text-[#6B5F52]">
                    {isUpcoming
                      ? `Starts in ${formatDurationCompact(startsInSec)}`
                      : isActive
                        ? `${formatDurationCompact(remainingSec)} left`
                        : isCompleted
                          ? 'Objective Complete'
                          : 'Ended'}
                  </span>
                </div>

                <h2 className="font-display text-2xl font-bold text-[#2B2620]">
                  {ev.title}
                </h2>
                <p className="text-sm text-[#5A5045] leading-relaxed">
                  {ev.storyLore}
                </p>
              </div>

              {/* Objective & Progress */}
              <div className="space-y-2 bg-[#FAF6EE] border border-[#E5DCCB] rounded-xl p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#2B2620] tabular-nums">
                  <span>{ev.objectiveLabel}</span>
                  <span>
                    {ev.currentProgress}/{ev.targetProgress}
                  </span>
                </div>
                <div className="w-full h-2 bg-[#EAE1CE] rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: isCompleted ? '#D99B16' : '#5C8D58',
                    }}
                  />
                </div>
              </div>

              {/* Rewards & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFE8D8]">
                <div className="flex items-center gap-3 text-xs text-[#5A5045] tabular-nums">
                  {ev.rewards.eggType && (
                    <EggArtwork eggType={ev.rewards.eggType} size="sm" preferSvg />
                  )}
                  <div>
                    <div className="font-semibold text-[#2B2620]">
                      +{ev.rewards.coins}g · +{ev.rewards.sunDrops} Sun Drops
                    </div>
                    <div>
                      +{ev.rewards.petTreats} Treats
                      {ev.rewards.eggType &&
                        ` · ${ev.rewards.eggCount ?? 1}x ${EGG_CONFIGS[ev.rewards.eggType].name}`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy || aiLoadingId === ev.id}
                    onClick={() => handleGenerateLore(ev.id)}
                    className="px-3 py-2 rounded-lg text-xs font-medium bg-[#F3ECE0] text-[#4A4137] hover:bg-[#E7DEC9] disabled:opacity-50 transition-colors cursor-pointer inline-flex items-center gap-1"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>{aiLoadingId === ev.id ? 'Writing...' : 'AI Lore'}</span>
                  </button>

                  {isActive && ev.currentProgress < ev.targetProgress && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onEventProgress(ev.id)}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#5C8D58] text-white hover:bg-[#4B7648] disabled:opacity-45 transition-colors cursor-pointer"
                    >
                      Participate (+1)
                    </button>
                  )}

                  {isCompleted && !ev.rewardClaimed && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onEventClaim(ev.id)}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#D99B16] text-white hover:bg-[#BE8510] transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Claim Reward</span>
                    </button>
                  )}

                  {ev.rewardClaimed && (
                    <span className="text-xs font-semibold text-[#4C7A49]">
                      Claimed
                    </span>
                  )}

                  {isExpired && (
                    <span className="text-xs font-medium text-[#8C7E6D]">
                      Expired
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Valley Almanac: All 8 Event Types */}
      <section className="rounded-2xl border border-[#E2D6C1] bg-[#FFFDF9] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#5C8D58]" />
          <h2 className="font-display text-xl font-bold text-[#2B2620]">
            Valley Event Almanac (8 Possible Events)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ALL_EVENT_TYPES.map((type) => {
            const tpl = EVENT_TEMPLATES[type];
            return (
              <div
                key={type}
                className="p-4 rounded-xl bg-[#FAF6EE] border border-[#E5DCCB] space-y-1.5"
              >
                <div className="font-semibold text-sm text-[#2B2620]">
                  {tpl.title}
                </div>
                <div className="text-xs text-[#6B5F52]">{tpl.spawnCondition}</div>
                <p className="text-xs text-[#5A5045] line-clamp-2">
                  {tpl.storyLore}
                </p>
                <div className="text-xs font-medium text-[#4C7A49] pt-1 tabular-nums">
                  {tpl.rewards.coins}g ·{' '}
                  {tpl.rewards.eggType ? EGG_CONFIGS[tpl.rewards.eggType].name : 'Bonus Items'}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
