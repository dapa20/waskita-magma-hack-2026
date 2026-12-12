import { GLOSSARY } from "../glossary.js";

/**
 * Istilah dengan penjelasan singkat. Tampil saat hover atau fokus keyboard.
 * `term` harus kunci di GLOSSARY.
 */
export default function Term({ term, children }) {
  const definition = GLOSSARY[term];
  if (!definition) return <>{children || term}</>;
  return (
    <span className="term" tabIndex={0} aria-label={`${children || term}: ${definition}`}>
      {children || term}
      <span className="term-tip" role="tooltip">
        {definition}
      </span>
    </span>
  );
}
