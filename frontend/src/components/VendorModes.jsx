export default function VendorModes({ modes, setModes }) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-semibold text-pine">Where should your business appear?</legend>
      <p className="text-sm text-sage">Select one or both.</p>
      <div className="flex flex-wrap gap-4">
        {Object.entries({ celebrations: "Celebrations", condolence: "Condolence" }).map(([mode, label]) => (
          <label key={mode} className="flex items-center gap-2 text-sm text-pine">
            <input type="checkbox" checked={modes[mode]} className="h-4 w-4 accent-pine"
              onChange={(event) => setModes({ ...modes, [mode]: event.target.checked })} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
