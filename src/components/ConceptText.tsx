const concepts = /(\b(?:owned heap buffer|heap buffer|String handle|character bytes|byte length|fixed size|UTF-8|String|Box|Copy|capacity|pointer|ownership|owner|borrow|scope|mutability|destructor|stack|heap)\b)/gi;

export default function ConceptText({ text }: { text: string }) {
  return <>{text.split(concepts).map((part, index) => index % 2 ? <strong key={index}>{part}</strong> : part)}</>;
}
