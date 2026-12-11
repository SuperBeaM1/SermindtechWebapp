import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  GraduationCap,
  ImageIcon,
  Landmark,
  Lock,
  MapPin,
  MessageCircle,
  Send,
  ShieldCheck,
  Smartphone,
  Upload,
  Wallet,
  Wrench,
  Zap,
} from "lucide-react";
import {
  Avatar,
  Badge,
  Coin,
  Line,
  Phone,
  Pill,
  QrCard,
  Stars,
  pane,
} from "./art-kit";
import { TOPICS, topicBySlug, type ArtKind } from "./topics";
import { toneName } from "../tones";

// Decorative pictures drawn with CSS and icons. No words inside, only numbers and symbols, so they need no translation.

function Scene({ kind }: { kind: ArtKind }) {
  switch (kind) {
    case "express":
      return (
        <>
          <span className="absolute left-1/2 top-1/2 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80 bg-white/20" />
          <span className="absolute left-1/2 top-1/2 size-36 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/90 bg-white/25" />
          <Badge
            icon={MapPin}
            size="size-14"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          />
          <span
            className={`absolute left-[10%] top-[18%] grid size-10 place-items-center rounded-full ${pane}`}
          >
            <Wrench className="size-5 text-cyan-600" aria-hidden />
          </span>
          <span
            className={`absolute right-[8%] top-[30%] grid size-10 place-items-center rounded-full ${pane}`}
          >
            <Zap className="size-5 text-orange-500" aria-hidden />
          </span>
          <span
            className={`absolute bottom-[14%] left-[16%] grid size-10 place-items-center rounded-full ${pane}`}
          >
            <Wrench className="size-5 text-fuchsia-600" aria-hidden />
          </span>
          <Pill className="absolute left-[2%] top-[42%] text-cyan-700">
            1.2 km
          </Pill>
          <Pill className="absolute right-[6%] top-[8%] text-orange-700">
            0.8 km
          </Pill>
          <Pill className="absolute bottom-[10%] right-[8%] text-indigo-700">
            3 km
          </Pill>
        </>
      );

    case "project":
      return (
        <>
          <div
            className={`absolute left-[6%] top-[8%] h-[84%] w-[88%] rounded-2xl p-3.5 ${pane}`}
          >
            <div className="flex items-center justify-between">
              <span className="w-1/2 space-y-1.5">
                <Line w="w-4/5" dark />
                <Line w="w-1/2" />
              </span>
              <Pill className="text-violet-700">3</Pill>
            </div>
            <div className="mt-3 space-y-2">
              {[
                ["from-cyan-300", "to-indigo-400", "฿ 1,800", false],
                ["from-violet-300", "to-fuchsia-400", "฿ 1,500", true],
                ["from-orange-300", "to-rose-400", "฿ 2,100", false],
              ].map(([from, to, price, on]) => (
                <div
                  key={String(price)}
                  className={`flex items-center gap-2.5 rounded-xl p-2 ${on ? "bg-violet-50 ring-2 ring-violet-400" : "bg-slate-50 ring-1 ring-slate-100"}`}
                >
                  <Avatar from={String(from)} to={String(to)} />
                  <span className="flex-1 space-y-1.5">
                    <Line w="w-3/5" dark />
                    <Stars n={4} className="size-2.5" />
                  </span>
                  <span className="text-sm font-bold tabular-nums text-slate-700">
                    {price}
                  </span>
                  {on && (
                    <Check
                      className="size-4 rounded-full bg-violet-600 p-0.5 text-white"
                      aria-hidden
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
          <Badge
            icon={Zap}
            className="absolute -right-1 top-[2%] rotate-6"
            size="size-10"
          />
        </>
      );

    case "escrow":
      return (
        <>
          <span className="absolute left-[14%] right-[14%] top-1/2 h-0.5 -translate-y-1/2 border-t-2 border-dashed border-white" />
          <span
            className={`absolute left-[4%] top-1/2 grid size-16 -translate-y-1/2 place-items-center rounded-2xl ${pane}`}
          >
            <Smartphone className="size-8 text-cyan-600" aria-hidden />
          </span>
          <span className="brand-gradient absolute left-1/2 top-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[1.7rem] text-white shadow-[0_22px_36px_-14px_var(--art-shadow)] ring-4 ring-white">
            <ShieldCheck className="size-12" aria-hidden />
            <Lock
              className="absolute -bottom-3 -right-3 size-9 rounded-full bg-white p-2 text-fuchsia-600 shadow-md"
              aria-hidden
            />
          </span>
          <span
            className={`absolute right-[4%] top-1/2 grid size-16 -translate-y-1/2 place-items-center rounded-2xl ${pane}`}
          >
            <Wrench className="size-8 text-orange-500" aria-hidden />
          </span>
          <Coin className="absolute left-[24%] top-[26%] -rotate-12" />
          <Coin
            className="absolute bottom-[22%] right-[24%] rotate-12"
            size="size-7 text-xs"
          />
          <ArrowRight
            className="absolute left-[26%] top-[54%] size-5 text-white drop-shadow"
            aria-hidden
          />
          <ArrowRight
            className="absolute right-[26%] top-[54%] size-5 text-white drop-shadow"
            aria-hidden
          />
        </>
      );

    case "vetted":
      return (
        <>
          <div
            className={`absolute left-[8%] top-[16%] w-[72%] rounded-2xl p-3.5 ${pane}`}
          >
            <div className="flex items-center gap-3">
              <Avatar
                from="from-cyan-300"
                to="to-indigo-400"
                className="size-14 rounded-xl"
              />
              <span className="flex-1 space-y-2">
                <Line w="w-4/5" dark />
                <Line w="w-3/5" />
                <Line w="w-2/5" />
              </span>
            </div>
            <div className="mt-3.5 flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 ring-1 ring-slate-100">
              <Stars />
              <GraduationCap className="size-5 text-indigo-600" aria-hidden />
            </div>
          </div>
          <Badge
            icon={BadgeCheck}
            size="size-20"
            className="absolute bottom-[10%] right-[6%] rotate-6"
          />
          <Pill className="absolute right-[10%] top-[10%] text-violet-700">
            4.9
          </Pill>
        </>
      );

    case "post":
      return (
        <>
          <Phone className="left-1/2 top-[5%] h-[90%] w-[10.5rem] -translate-x-1/2">
            <div className="space-y-2.5 px-1">
              <div className="rounded-lg bg-slate-50 p-2 ring-1 ring-slate-100">
                <Line w="w-2/5" />
                <span className="mt-1.5 block">
                  <Line w="w-4/5" dark />
                </span>
              </div>
              <div className="rounded-lg bg-slate-50 p-2 ring-1 ring-slate-100">
                <Line w="w-1/3" />
                <span className="mt-1.5 block space-y-1">
                  <Line dark />
                  <Line w="w-3/4" dark />
                </span>
              </div>
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="grid aspect-square flex-1 place-items-center rounded-lg bg-gradient-to-br from-cyan-100 to-violet-200"
                  >
                    <ImageIcon
                      className="size-3.5 text-violet-500"
                      aria-hidden
                    />
                  </span>
                ))}
              </div>
              <span className="btn-brand block h-8 rounded-lg" />
            </div>
          </Phone>
          <Badge
            icon={Zap}
            className="absolute left-[4%] top-[18%] -rotate-6"
            size="size-12"
          />
          <span
            className={`absolute right-[4%] top-[40%] grid size-12 place-items-center rounded-2xl ${pane}`}
          >
            <Camera className="size-6 text-fuchsia-600" aria-hidden />
          </span>
          <Pill className="absolute bottom-[14%] left-[2%] text-indigo-700">
            ฿ 1,500
          </Pill>
        </>
      );

    case "choose":
      return (
        <>
          {[
            {
              cls: "left-[2%] top-[22%] -rotate-[9deg]",
              from: "from-cyan-300",
              to: "to-indigo-400",
              price: "฿ 1,800",
            },
            {
              cls: "right-[2%] top-[22%] rotate-[9deg]",
              from: "from-orange-300",
              to: "to-rose-400",
              price: "฿ 2,100",
            },
          ].map((c) => (
            <div
              key={c.price}
              className={`absolute w-[8.2rem] rounded-2xl p-3 opacity-90 ${pane} ${c.cls}`}
            >
              <Avatar from={c.from} to={c.to} className="mx-auto size-11" />
              <span className="mt-2.5 block space-y-1.5">
                <Line w="w-3/4" dark />
                <Line w="w-1/2" />
              </span>
              <span className="mt-2.5 block text-center text-sm font-bold tabular-nums text-slate-600">
                {c.price}
              </span>
            </div>
          ))}
          <div
            className={`absolute left-1/2 top-[8%] w-[9.6rem] -translate-x-1/2 rounded-2xl p-3.5 ring-2 ring-violet-400 ${pane}`}
          >
            <Avatar
              from="from-violet-300"
              to="to-fuchsia-400"
              className="mx-auto size-14"
            />
            <span className="mt-3 block space-y-1.5">
              <Line w="w-4/5" dark />
              <Line w="w-3/5" />
            </span>
            <span className="mt-2.5 flex justify-center">
              <Stars />
            </span>
            <span className="mt-2.5 block text-center text-base font-bold tabular-nums text-violet-700">
              ฿ 1,500
            </span>
          </div>
          <Badge
            icon={Check}
            className="absolute left-1/2 top-[3%] ml-[3.4rem]"
            size="size-9"
          />
          <span className="btn-brand absolute bottom-[7%] left-1/2 grid h-9 w-32 -translate-x-1/2 place-items-center rounded-full">
            <Check className="size-5" aria-hidden />
          </span>
        </>
      );

    case "pay":
      return (
        <>
          <div
            className={`absolute right-[6%] top-[12%] w-[9rem] rotate-6 rounded-2xl p-3.5 ${pane}`}
          >
            <div className="flex items-center justify-between">
              <Check
                className="size-6 rounded-full bg-emerald-500 p-1 text-white"
                aria-hidden
              />
              <span className="text-sm font-bold tabular-nums text-slate-700">
                ฿ 1,500
              </span>
            </div>
            <span className="mt-3 block space-y-1.5">
              <Line dark />
              <Line w="w-4/5" />
              <Line w="w-2/3" />
            </span>
            <span className="mt-3 block h-7 rounded-lg bg-slate-100" />
          </div>
          <QrCard className="absolute left-[6%] top-[22%] -rotate-6" />
          <Badge
            icon={ShieldCheck}
            size="size-14"
            className="absolute bottom-[8%] left-[28%]"
          />
          <Coin
            className="absolute bottom-[14%] right-[12%] rotate-12"
            size="size-10 text-base"
          />
        </>
      );

    case "confirm":
      return (
        <>
          <span className="absolute left-1/2 top-1/2 size-52 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80 bg-white/25" />
          <Badge
            icon={Check}
            size="size-28"
            className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2"
          />
          <span
            className={`absolute left-1/2 top-[7%] -translate-x-1/2 rounded-full px-3 py-1.5 ${pane}`}
          >
            <Stars className="size-4" />
          </span>
          <span
            className={`absolute bottom-[8%] right-[4%] flex items-center gap-2 rounded-2xl px-3 py-2 ${pane}`}
          >
            <Wallet className="size-6 text-indigo-600" aria-hidden />
            <span className="text-sm font-bold tabular-nums text-slate-700">
              ฿ 1,350
            </span>
          </span>
          <Coin className="absolute bottom-[28%] left-[18%] -rotate-12" />
          <Coin
            className="absolute right-[18%] top-[26%] rotate-12"
            size="size-7 text-xs"
          />
          <span className="absolute left-[8%] top-[20%] size-2.5 rounded-full bg-fuchsia-400" />
          <span className="absolute right-[10%] top-[48%] size-2 rounded-full bg-cyan-400" />
          <span className="absolute bottom-[12%] left-[44%] size-2 rounded-full bg-orange-400" />
        </>
      );

    case "verify":
      return (
        <>
          <div
            className={`absolute left-[4%] top-[14%] w-[68%] -rotate-3 rounded-2xl p-3.5 ${pane}`}
          >
            <div className="flex items-center gap-3">
              <Avatar
                from="from-cyan-300"
                to="to-indigo-400"
                className="size-14 rounded-xl"
              />
              <span className="flex-1 space-y-2">
                <Line w="w-4/5" dark />
                <Line w="w-3/5" />
                <Line w="w-1/2" />
              </span>
            </div>
            <span className="mt-3 block h-6 rounded-md bg-gradient-to-r from-slate-100 to-slate-200" />
          </div>
          <div
            className={`absolute bottom-[8%] left-[18%] flex w-[8.5rem] items-center gap-2 rounded-xl px-3 py-2 ${pane}`}
          >
            <Upload className="size-5 text-violet-600" aria-hidden />
            <Line w="flex-1" />
          </div>
          <Badge
            icon={ShieldCheck}
            size="size-20"
            className="absolute bottom-[10%] right-[6%] rotate-6"
          />
          <GraduationCap
            className={`absolute right-[8%] top-[10%] size-11 rounded-2xl p-2.5 text-indigo-600 ${pane}`}
            aria-hidden
          />
        </>
      );

    case "offer":
      return (
        <>
          <div
            className={`absolute left-[5%] top-[6%] w-[90%] space-y-2 rounded-2xl p-3 ${pane}`}
          >
            {[
              ["text-cyan-600", "0.8 km"],
              ["text-orange-500", "2 km"],
            ].map(([c, d]) => (
              <div
                key={d}
                className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2 ring-1 ring-slate-100"
              >
                <MapPin className={`size-5 ${c}`} aria-hidden />
                <span className="flex-1 space-y-1.5">
                  <Line w="w-3/4" dark />
                  <Line w="w-1/2" />
                </span>
                <span className="text-xs font-bold tabular-nums text-slate-500">
                  {d}
                </span>
              </div>
            ))}
            <div className="rounded-xl bg-violet-50 p-2 ring-2 ring-violet-400">
              <div className="flex items-center gap-2.5">
                <MapPin className="size-5 text-fuchsia-600" aria-hidden />
                <span className="flex-1 space-y-1.5">
                  <Line w="w-2/3" dark />
                  <Line w="w-2/5" />
                </span>
                <span className="text-xs font-bold tabular-nums text-slate-500">
                  1.2 km
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="flex h-8 flex-1 items-center rounded-lg bg-white px-2.5 text-sm font-bold tabular-nums text-slate-700 ring-1 ring-violet-200">
                  ฿ 1,200
                </span>
                <span className="btn-brand grid size-8 place-items-center rounded-lg">
                  <Send className="size-4" aria-hidden />
                </span>
              </div>
            </div>
          </div>
          <Badge
            icon={Zap}
            size="size-10"
            className="absolute -right-1 bottom-[2%] rotate-6"
          />
        </>
      );

    case "work":
      return (
        <>
          <div
            className={`absolute left-[6%] top-[8%] w-[88%] space-y-2.5 rounded-2xl p-3.5 ${pane}`}
          >
            <div className="flex items-end gap-2">
              <Avatar
                from="from-cyan-300"
                to="to-indigo-400"
                className="size-7"
              />
              <span className="w-3/5 space-y-1.5 rounded-2xl rounded-bl-sm bg-slate-100 px-3 py-2.5">
                <Line dark />
                <Line w="w-2/3" dark />
              </span>
            </div>
            <div className="flex justify-end">
              <span className="brand-gradient w-1/2 space-y-1.5 rounded-2xl rounded-br-sm px-3 py-2.5">
                <span className="block h-2 rounded-full bg-white/80" />
                <span className="block h-2 w-2/3 rounded-full bg-white/60" />
              </span>
            </div>
            <div className="flex items-center gap-1.5 pt-1.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`h-1.5 flex-1 rounded-full ${i < 2 ? "brand-gradient" : "bg-slate-200"}`}
                />
              ))}
            </div>
          </div>
          <Badge
            icon={MessageCircle}
            size="size-11"
            className="absolute -right-1 top-[1%] rotate-6"
          />
          <span
            className={`absolute bottom-[4%] left-[6%] grid size-12 place-items-center rounded-2xl ${pane}`}
          >
            <Wrench className="size-6 text-orange-500" aria-hidden />
          </span>
          <Pill className="absolute bottom-[8%] right-[6%] flex items-center gap-1 text-indigo-700">
            <Lock className="size-3.5" aria-hidden /> ฿ 1,500
          </Pill>
        </>
      );

    case "paid":
      return (
        <>
          <div className="brand-gradient absolute left-[6%] top-[10%] w-[66%] -rotate-3 rounded-2xl p-4 text-white shadow-[0_22px_36px_-16px_var(--art-shadow)] ring-2 ring-white/70">
            <Wallet className="size-7" aria-hidden />
            <span className="mt-3 block text-2xl font-bold tabular-nums">
              ฿ 1,350
            </span>
            <span className="mt-2 block h-1.5 w-1/2 rounded-full bg-white/60" />
          </div>
          <ArrowRight
            className="absolute left-[44%] top-[58%] size-6 rotate-45 text-white drop-shadow"
            aria-hidden
          />
          <div
            className={`absolute bottom-[8%] right-[6%] flex items-center gap-2.5 rounded-2xl p-3 ${pane}`}
          >
            <Landmark className="size-7 text-indigo-600" aria-hidden />
            <span className="space-y-1.5">
              <Line w="w-14" dark />
              <Line w="w-9" />
            </span>
          </div>
          <Coin
            className="absolute right-[8%] top-[14%] rotate-12"
            size="size-12 text-lg"
          />
          <Coin
            className="absolute bottom-[34%] left-[8%] -rotate-12"
            size="size-7 text-xs"
          />
        </>
      );
  }
}

/** Decorative picture for one topic. `tone` is one of the cat-* colour classes. `compact` is the small version used on cards. */
export function LearnArt({
  kind,
  tone,
  className = "",
  compact = false,
  wide = false,
}: {
  kind: ArtKind;
  tone: string;
  className?: string;
  compact?: boolean;
  /** A 2:1 banner for menu cards: the scene is scaled to the height, so it is never cropped. */
  wide?: boolean;
}) {
  // The scene is 21rem x 17rem. It is centred absolutely and scaled by the width of the tile, so it never gets cropped.
  const scale = wide
    ? "scale-[0.35] @[12rem]:scale-[0.41] @[16rem]:scale-[0.5] @[20rem]:scale-[0.6] @[24rem]:scale-[0.72] @[28rem]:scale-[0.85]"
    : "scale-[0.7] @[17rem]:scale-[0.78] @[21rem]:scale-[0.95] @[27rem]:scale-[1.1] @[34rem]:scale-[1.3]";
  return (
    <div
      aria-hidden
      className={`cat-art ${tone} @container ${wide ? "aspect-[2/1]" : "aspect-[5/4]"} !h-auto w-full ring-1 ring-white ${compact || wide ? "rounded-xl" : "rounded-3xl"} ${className}`}
    >
      <div className={`absolute left-1/2 top-1/2 h-[17rem] w-[21rem] -translate-x-1/2 -translate-y-1/2 ${scale}`}>
        <Scene kind={kind} />
      </div>
    </div>
  );
}

/** The picture of a topic in its own colour, for cards that link to /learn/<slug>. Fills the top of a card. */
export function TopicArt({
  slug,
  compact = true,
  wide = false,
  className = "",
}: {
  slug: string;
  compact?: boolean;
  wide?: boolean;
  className?: string;
}) {
  const topic = topicBySlug(slug);
  if (!topic) return null;
  return (
    <LearnArt
      kind={topic.art}
      tone={`cat-${toneName(TOPICS.indexOf(topic))}`}
      compact={compact}
      wide={wide}
      className={className}
    />
  );
}
