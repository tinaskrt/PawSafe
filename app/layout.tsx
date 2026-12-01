import './globals.css';
import type { ReactNode } from 'react';
export const metadata={title:'PawSafe',description:'Together, we bring paws home.'};
export default function Layout({children}:{children:ReactNode}){return <html lang="en"><body className="antialiased">{children}</body></html>}
