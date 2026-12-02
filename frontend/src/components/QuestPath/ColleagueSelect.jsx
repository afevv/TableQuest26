function ColleagueSelect({ colleagues, value, onChange }) {
  return (
    <label className="mt-4 block text-xs font-semibold text-[#566276]">
      Who did you talk to?
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-10 w-full rounded-xl border border-[#d8dee8] bg-white px-3 text-sm text-[#19253a]"
      >
        <option value="">Nobody</option>
        {colleagues.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export default ColleagueSelect;
