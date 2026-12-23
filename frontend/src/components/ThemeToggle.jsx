// Switches between the dark and light colours
function ThemeToggle({ theme, onToggle }) {
  return (
    <button type="button" className="button theme-toggle" onClick={onToggle}>
      {theme === "dark" ? "Light mode" : "Dark mode"}
    </button>
  );
}

export default ThemeToggle;
