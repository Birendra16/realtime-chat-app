const colors = ['#9a3412', '#3f6212', '#155e75', '#3730a3', '#86198f', '#9f1239'];

function pickColor(id: string): string | undefined {
    const sum = [...id].reduce((total, letter) => total + letter.charCodeAt(0), 0);
    return colors[sum % colors.length];
}

function getInitials(name: string): string {
    const words = name.trim().split(/\s+/).slice(0, 2);
    return words.map((word) => [...word][0]?.toUpperCase()).join('');
}

export function Avatar({ id, name }: { id: string; name: string }) {
    return (
        <span
            aria-hidden="true"
            style={{ backgroundColor: pickColor(id) }}
            className="grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold text-white"
        >
            {getInitials(name)}
        </span>
    );
}
