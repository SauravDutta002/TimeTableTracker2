export default function MarksCard({ subject }) {
  const { name, marks } = subject;

  // Check if it's a grade-only subject (like "- Grade" with value "A+")
  const isGradeOnly =
    marks.length === 1 &&
    marks[0].element.toLowerCase().includes('grade');

  // Calculate totals
  let totalMax = 0;
  let totalObtained = 0;
  let hasNumericMarks = false;

  marks.forEach((m) => {
    const max = parseFloat(m.total);
    const obt = parseFloat(m.obtained);
    if (!isNaN(max) && !isNaN(obt)) {
      totalMax += max;
      totalObtained += obt;
      hasNumericMarks = true;
    }
  });

  const percentage = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(1) : null;

  let colorClass = 'text-emerald-500';
  
  if (percentage) {
    const p = parseFloat(percentage);
    if (p < 50) {
      colorClass = 'text-rose-500';
    } else if (p < 75) {
      colorClass = 'text-amber-500';
    }
  }

  return (
    <div className="animate-fade-up comic-card py-4">
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="text-[17px] text-emerald-950 leading-snug">
          {name}
        </h3>
        {percentage && (
          <span className={`shrink-0 text-[17px] tabular-nums ${colorClass}`}>
            {percentage}%
          </span>
        )}
      </div>

      {isGradeOnly ? (
        <div className="flex justify-center py-3">
          <span className="text-3xl font-bold text-emerald-900/80 ">
            {marks[0].obtained}
          </span>
        </div>
      ) : (
        <div className="overflow-hidden">
          <table className="w-full text-left text-[13px]">
            <thead className="text-emerald-950/65">
              <tr>
                <th className="py-1.5">Component</th>
                <th className="py-1.5 text-right">Max</th>
                <th className="py-1.5 text-right">Obtained</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/5 text-emerald-950 font-medium">
              {marks.map((m, i) => (
                <tr key={i}>
                  <td className="py-1.5">{m.element}</td>
                  <td className="py-1.5 text-right">{m.total}</td>
                  <td className="py-1.5 text-right">{m.obtained}</td>
                </tr>
              ))}
              {hasNumericMarks && (
                <tr className="font-semibold">
                  <td className="py-1.5">Total</td>
                  <td className="py-1.5 text-right">{totalMax}</td>
                  <td className="py-1.5 text-right text-emerald-700">{totalObtained}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
