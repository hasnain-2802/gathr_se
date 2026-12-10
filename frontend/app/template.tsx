// A template (unlike a layout) re-mounts on every navigation,
// so this plays the page-enter animation each time you change page.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
