import type { Problem } from '@/modding/format';

/** What is wrong with a mod's files, in the words its author needs. */
export function Problems({ problems }: { problems: readonly Problem[] }) {
  return (
    <ul className="mod-problems">
      {problems.map(({ where, message }, index) => (
        <li key={index}>
          <strong>{where}</strong> {message}
        </li>
      ))}
    </ul>
  );
}
