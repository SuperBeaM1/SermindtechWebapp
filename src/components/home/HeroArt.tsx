import {
  BadgeCheck,
  Bell,
  Check,
  HelpCircle,
  Lock,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Star,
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
  Stars,
  pane,
} from "../learn/art-kit";

// Big picture for the home page hero: a phone with a job and offers, and cards floating around it
// for the platform's promises (verified technicians, held payment, nearby jobs, reviews).
// Decorative and wordless, so it needs no translation.
export function HeroArt() {
  return (
    <div
      aria-hidden
      className="cat-violet relative mx-auto h-[20rem] w-full max-w-[26rem] sm:h-[25rem] lg:mx-0 lg:ml-auto"
    >
      <div className="absolute left-1/2 top-0 h-[25rem] w-[26rem] origin-top -translate-x-1/2 scale-[0.78] sm:scale-100">
        <span className="absolute left-1/2 top-[52%] size-[21rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-cyan-200 via-violet-200 to-fuchsia-300 opacity-80" />
        <span className="absolute left-1/2 top-[52%] size-[25rem] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-violet-300/70" />
        <span
          className="absolute inset-0 opacity-70 [mask-image:radial-gradient(closest-side,#000,transparent)]"
          style={{
            backgroundImage:
              "radial-gradient(rgb(139 92 246 / 0.35) 1.4px, transparent 1.8px)",
            backgroundSize: "18px 18px",
          }}
        />

        <Phone className="left-1/2 top-[5%] h-[21.5rem] w-[11.8rem] -translate-x-1/2">
          <div className="space-y-2.5 px-1">
            <div className="flex items-center gap-2">
              <span className="brand-gradient size-6 rounded-lg" />
              <span className="flex-1 space-y-1">
                <Line w="w-3/5" dark />
                <Line w="w-2/5" />
              </span>
            </div>
            <div className="rounded-xl bg-violet-50 p-2.5 ring-1 ring-violet-100">
              <div className="flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-full bg-orange-100 text-orange-600">
                  <Zap className="size-3.5" aria-hidden />
                </span>
                <span className="flex-1 space-y-1">
                  <Line w="w-4/5" dark />
                  <Line w="w-1/2" />
                </span>
              </div>
              <span className="mt-2 block space-y-1">
                <Line />
                <Line w="w-3/4" />
              </span>
              <span className="mt-2 flex items-center justify-between text-sm font-bold tabular-nums text-violet-700">
                <span>฿ 1,500</span>
                <MapPin className="size-4 text-fuchsia-600" aria-hidden />
              </span>
            </div>
            {[
              ["from-cyan-300", "to-indigo-400", "฿ 1,200", false],
              ["from-violet-300", "to-fuchsia-400", "฿ 1,350", true],
              ["from-orange-300", "to-rose-400", "฿ 1,600", false],
            ].map(([f, t, price, on]) => (
              <div
                key={String(price)}
                className={`flex items-center gap-2 rounded-lg p-1.5 ${on ? "bg-violet-50 ring-2 ring-violet-400" : "bg-slate-50 ring-1 ring-slate-100"}`}
              >
                <Avatar from={String(f)} to={String(t)} className="size-6" />
                <span className="flex-1 space-y-1">
                  <Line w="w-3/5" dark />
                  <Stars n={3} className="size-2" />
                </span>
                <span className="text-xs font-bold tabular-nums text-slate-700">
                  {price}
                </span>
              </div>
            ))}
            <span className="btn-brand block h-8 rounded-lg" />
          </div>
        </Phone>

        <div
          className={`floaty absolute -left-[1%] top-[9%] w-[9.6rem] rounded-2xl p-2.5 ${pane}`}
        >
          <div className="flex items-center gap-2">
            <Avatar
              from="from-cyan-300"
              to="to-indigo-400"
              className="size-9"
            />
            <span className="flex-1 space-y-1.5">
              <Line w="w-4/5" dark />
              <Stars className="size-2.5" />
            </span>
          </div>
          <BadgeCheck
            className="brand-gradient absolute -right-2 -top-2 size-7 rounded-full p-1 text-white ring-2 ring-white"
            aria-hidden
          />
        </div>

        <div
          className={`floaty-slow absolute -right-[2%] top-[34%] flex items-center gap-2 rounded-2xl p-2.5 ${pane}`}
        >
          <Badge icon={ShieldCheck} size="size-10" />
          <span className="space-y-1">
            <span className="flex items-center gap-1 text-sm font-bold tabular-nums text-slate-700">
              <Lock className="size-3.5 text-fuchsia-600" aria-hidden /> ฿ 1,350
            </span>
            <Line w="w-14" />
          </span>
        </div>

        <div
          className={`floaty-slow absolute bottom-[13%] -left-[2%] flex items-center gap-2 rounded-2xl p-2.5 ${pane}`}
        >
          <span className="grid size-9 place-items-center rounded-full bg-cyan-100 text-cyan-700">
            <MapPin className="size-5" aria-hidden />
          </span>
          <Pill className="text-cyan-700 !shadow-none">1.2 km</Pill>
        </div>

        <div
          className={`floaty absolute bottom-[6%] right-[3%] flex items-center gap-1.5 rounded-full py-1.5 pl-2 pr-3 ${pane}`}
        >
          <Star className="size-5 fill-amber-400 text-amber-400" aria-hidden />
          <span className="text-sm font-bold tabular-nums text-slate-700">
            4.9
          </span>
        </div>

        <span
          className={`floaty absolute right-[7%] top-[3%] grid size-11 place-items-center rounded-full ${pane}`}
        >
          <Wrench className="size-5 text-orange-500" aria-hidden />
        </span>
        <Check
          className="brand-gradient absolute left-[6%] top-[50%] size-6 rounded-full p-1 text-white ring-2 ring-white"
          aria-hidden
        />
        <Coin
          className="floaty-slow absolute left-[18%] bottom-[2%]"
          size="size-8 text-sm"
        />
        <span className="absolute right-[18%] top-[18%] size-2.5 rounded-full bg-fuchsia-400" />
        <span className="absolute left-[30%] top-[2%] size-2 rounded-full bg-cyan-400" />
        <span className="absolute right-[4%] bottom-[30%] size-2 rounded-full bg-orange-400" />
      </div>
    </div>
  );
}

// Side picture for the FAQ list: a question bubble answered by a checked bubble.
export function FaqArt({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`cat-indigo cat-art !h-auto aspect-[4/5] w-full rounded-3xl ring-1 ring-white ${className}`}
    >
      <div className="relative h-full w-full">
        <span className="absolute left-1/2 top-1/2 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/50" />
        <div
          className={`floaty absolute left-[9%] top-[14%] w-[62%] rounded-2xl rounded-bl-sm p-3 ${pane}`}
        >
          <div className="flex items-center gap-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-violet-100 text-violet-600">
              <HelpCircle className="size-5" />
            </span>
            <span className="flex-1 space-y-1.5">
              <Line w="w-full" dark />
              <Line w="w-2/3" />
            </span>
          </div>
        </div>
        <div
          className={`floaty-slow absolute bottom-[26%] right-[8%] w-[66%] rounded-2xl rounded-br-sm p-3 ${pane}`}
        >
          <div className="flex items-center gap-2">
            <span className="flex-1 space-y-1.5">
              <Line w="w-full" dark />
              <Line />
              <Line w="w-3/4" />
            </span>
            <Check className="brand-gradient size-8 shrink-0 rounded-full p-1.5 text-white" />
          </div>
        </div>
        <span
          className={`floaty absolute bottom-[9%] left-[14%] grid size-12 place-items-center rounded-2xl ${pane}`}
        >
          <MessageCircle className="size-6 text-fuchsia-500" />
        </span>
        <span className="absolute right-[14%] top-[10%] size-2.5 rounded-full bg-cyan-400" />
        <span className="absolute left-[8%] top-[48%] size-2 rounded-full bg-orange-400" />
      </div>
    </div>
  );
}

// Phone with a LINE chat for the "link LINE" section: the user sends "LINK <code>", the OA answers,
// and job notifications start arriving. Wordless apart from the example code, so it needs no translation.
export function LineArt({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`cat-cyan cat-art !h-auto aspect-[4/5] w-full rounded-3xl ring-1 ring-white ${className}`}
    >
      <div className="relative h-full w-full">
        <span className="absolute left-1/2 top-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/50" />
        <div className="absolute left-1/2 top-[8%] w-[62%] -translate-x-1/2 overflow-hidden rounded-[1.6rem] bg-white shadow-[0_22px_40px_-18px_var(--art-shadow)] ring-4 ring-white/70">
          <div className="flex items-center gap-2 bg-[#06C755] px-3 py-2.5">
            <span className="brand-gradient grid size-7 place-items-center rounded-full text-white">
              <Wrench className="size-3.5" />
            </span>
            <span className="flex-1 space-y-1">
              <span className="block h-1.5 w-2/3 rounded-full bg-white/90" />
              <span className="block h-1.5 w-1/3 rounded-full bg-white/50" />
            </span>
          </div>
          <div className="min-h-[17rem] space-y-3 bg-sky-50 px-3 py-4">
            <div className="w-4/5 space-y-1.5 rounded-2xl rounded-tl-sm bg-white p-2.5 shadow-sm">
              <Line w="w-full" dark />
              <Line w="w-2/3" />
            </div>
            <div className="ml-auto w-fit rounded-2xl rounded-tr-sm bg-[#06C755] px-3 py-2 text-xs font-bold tracking-wide text-white shadow-sm">
              LINK 7K3M9XQ2
            </div>
            <div className="flex w-4/5 items-center gap-2 rounded-2xl rounded-tl-sm bg-white p-2.5 shadow-sm">
              <Check className="size-6 shrink-0 rounded-full bg-[#06C755] p-1 text-white" />
              <span className="flex-1 space-y-1.5">
                <Line w="w-full" dark />
                <Line w="w-1/2" />
              </span>
            </div>
            <div className="flex w-4/5 items-center gap-2 rounded-2xl rounded-tl-sm bg-white p-2.5 shadow-sm">
              <Bell className="size-6 shrink-0 rounded-full bg-orange-100 p-1 text-orange-600" />
              <span className="flex-1 space-y-1.5">
                <Line w="w-full" dark />
                <Line w="w-3/4" />
              </span>
            </div>
          </div>
        </div>
        <div
          className={`floaty absolute right-[5%] top-[22%] flex items-center gap-2 rounded-2xl p-2.5 ${pane}`}
        >
          <span className="grid size-8 place-items-center rounded-xl bg-violet-100 text-violet-600">
            <Zap className="size-4" />
          </span>
          <span className="w-14 space-y-1.5">
            <Line w="w-full" dark />
            <Line w="w-2/3" />
          </span>
        </div>
        <div
          className={`floaty-slow absolute bottom-[10%] left-[4%] flex items-center gap-2 rounded-2xl p-2.5 ${pane}`}
        >
          <span className="grid size-8 place-items-center rounded-xl bg-emerald-100 text-emerald-600">
            <MessageCircle className="size-4" />
          </span>
          <span className="w-14 space-y-1.5">
            <Line w="w-full" dark />
            <Line w="w-1/2" />
          </span>
        </div>
        <span className="absolute right-[12%] bottom-[16%] size-2.5 rounded-full bg-fuchsia-400" />
        <span className="absolute left-[10%] top-[12%] size-2 rounded-full bg-orange-400" />
      </div>
    </div>
  );
}
