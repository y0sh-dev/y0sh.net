/**
 * Current environment snapshot rendered as a flat specification sheet on `/setup/`.
 * Keep entries concise (use `note` for 1-line design intent) and bump `snapshotDate`
 * whenever tools or desktop components change. Deeper rationale belongs in
 * `src/content/setup/*.md`.
 */
export interface SetupItem {
  label: string;
  value: string;
  note?: string;
  href?: string;
}

export interface SetupGroup {
  title: string;
  items: SetupItem[];
}

export const snapshotDate = '2026-12';

export const dotfilesRepo = {
  name: 'y0sh-dev/yosana-dotfiles',
  url: 'https://github.com/y0sh-dev/yosana-dotfiles',
  manager: 'yadm',
};

export const setupGroups: SetupGroup[] = [
  {
    title: 'Core',
    items: [
      { label: 'OS', value: 'Arch Linux' },
      { label: 'Dotfiles', value: 'yadm', href: 'https://github.com/y0sh-dev/yosana-dotfiles', note: 'y0sh-dev/yosana-dotfiles' },
      { label: 'IME', value: 'fcitx5' },
      { label: 'Portal', value: 'xdg-desktop-portal' },
    ],
  },
  {
    title: 'Compositor & Shell',
    items: [
      { label: 'Compositor', value: 'Hyprland', note: 'hyprlua — modular Lua configuration' },
      { label: 'Shell / Bar', value: 'Quickshell', note: 'QML panels, native MPRIS IPC (legacy Eww retained)' },
      { label: 'Launcher', value: 'Rofi' },
      { label: 'Notification', value: 'SwayNC' },
    ],
  },
  {
    title: 'Terminal & Editor',
    items: [
      { label: 'Terminal', value: 'Kitty' },
      { label: 'Shell', value: 'Zsh' },
      { label: 'Editor', value: 'Neovim' },
      { label: 'Clipboard', value: 'y4p', note: 'self-built clipboard tool (y4p-rofi)' },
    ],
  },
  {
    title: 'Utilities & Audio',
    items: [
      { label: 'Audio', value: 'PipeWire', note: 'with EasyEffects inline DSP' },
      { label: 'Capture', value: 'Grim + Slurp + Satty', note: 'wf-recorder for video' },
      { label: 'Display / Color', value: 'hyprsunset / hyprpicker' },
      { label: 'Colours / Font', value: 'pywal / fontconfig' },
    ],
  },
];
