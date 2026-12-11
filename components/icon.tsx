// The one Phosphor wrapper (DESIGN-SYSTEM.md 3.5). Icons come from the icon
// map only; weight is regular, or fill for the active tab and "on" toggles.
import {
  At,
  BookmarksSimple,
  Bell,
  CaretDown,
  CaretLeft,
  CaretRight,
  CaretUp,
  ChatCircle,
  Check,
  DotsThree,
  EyeSlash,
  GoogleLogo,
  Info,
  House,
  Images,
  GearSix,
  LinkSimple,
  LockSimple,
  MagnifyingGlass,
  MonitorPlay,
  PaperPlaneRight,
  PencilSimple,
  Plus,
  Question,
  Robot,
  ShareNetwork,
  SlidersHorizontal,
  BookmarkSimple,
  Camera,
  SignOut,
  Trash,
  UserCircle,
  UserPlus,
  UsersThree,
  WarningCircle,
  WifiSlash,
  X,
  ArrowSquareOut,
  Export,
  ArrowCounterClockwise,
  FilmSlate,
  Lightbulb,
  UsersFour,
  SquaresFour,
  Columns,
  Square,
} from "@phosphor-icons/react/dist/ssr";

export const icons = {
  add: Plus,
  vouched: Check,
  search: MagnifyingGlass,
  close: X,
  back: CaretLeft,
  // Onward to a page, like the conversation's title bar (DS 5.17)
  forward: CaretRight,
  switcher: CaretDown,
  // Collapsible sections on the title page (DS 5.7)
  expand: CaretDown,
  collapse: CaretUp,
  details: Info,
  share: ShareNetwork,
  // Share a title from a Home card through the system share sheet (DS 4.2.2 home, v3.9.0)
  shareOut: Export,
  replay: ArrowCounterClockwise,
  copyLink: LinkSimple,
  settings: GearSix,
  group: UsersThree,
  friends: UserPlus,
  home: House,
  activity: Bell,
  more: DotsThree,
  whereToWatch: MonitorPlay,
  // The title page's cast and context sections (PRD F16.12)
  cast: UsersFour,
  whyItMatters: Lightbulb,
  behindTheScenes: FilmSlate,
  list: BookmarksSimple,
  you: UserCircle,
  private: LockSimple,
  edit: PencilSimple,
  remove: Trash,
  error: WarningCircle,
  offline: WifiSlash,
  help: Question,
  robot: Robot,
  signOut: SignOut,
  comment: ChatCircle,
  mention: At,
  spoiler: EyeSlash,
  send: PaperPlaneRight,
  google: GoogleLogo,
  screenshots: Images,
  // External links that open a new tab (DS 4.1.3)
  external: ArrowSquareOut,
  // The list's Filters chip (DS 5.6)
  filters: SlidersHorizontal,
  // Want to watch: regular when off, fill when it's on (PRD F17)
  wantToWatch: BookmarkSimple,
  // Profile photo (PRD F2.4)
  photo: Camera,
  // View modes: Grid, Cards, Single (DS 4.1.25)
  layoutGrid: SquaresFour,
  layoutCards: Columns,
  layoutSingle: Square,
} as const;

export type IconName = keyof typeof icons;

export type IconProps = {
  name: IconName;
  /** 16 inline with caption, 20 default, 24 in the tab bar and top bar. */
  size?: 16 | 20 | 24;
  weight?: "regular" | "fill";
  /** Icon-only meaning. Omit when the icon sits next to text (it's then hidden). */
  label?: string;
  className?: string;
};

export function Icon({ name, size = 20, weight = "regular", label, className }: IconProps) {
  const Component = icons[name];
  return (
    <Component
      size={size}
      weight={weight}
      color="currentColor"
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      focusable="false"
    />
  );
}
