import { Avatar } from '../../components/Avatar';
import type { OnlineUser, Stats } from '../../lib/types';

interface ChatDetailsProps {
    stats: Stats | null;
    online: OnlineUser[];
    userId: string;
}

function Total({ label, value }: { label: string; value: number | undefined }) {
    return (
        <div>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="text-2xl font-bold tabular-nums">{value ?? '–'}</dd>
        </div>
    );
}

export function ChatDetails({ stats, online, userId }: ChatDetailsProps) {
    return (
        <div className="space-y-5 p-4">
            <dl className="flex gap-6">
                <Total label="Total messages" value={stats?.totalMessages} />
                <Total label="Total users" value={stats?.totalUsers} />
            </dl>
            <section>
                <h2 className="mb-3 text-sm font-bold">Online ({online.length})</h2>
                <ul className="space-y-2 text-sm">
                    {online.map(({ id, name }) => (
                        <li key={id} className="flex items-center gap-2">
                            <Avatar id={id} name={name} />
                            <span className="truncate">{name}</span>
                            {id === userId && <span className="text-muted">(you)</span>}
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}
