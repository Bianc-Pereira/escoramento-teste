import Image from 'next/image';
import Link from 'next/link';
import logo from '../assets/logo.svg';

export default function Header({ admin = false, onLogout }: { admin?: boolean; onLogout?: () => void } = {}) {
  return (
    <header className="site-header">
      <div className="shell header-content">
        <Link href="/" aria-label="Página inicial">
          <Image src={logo} alt="Logo institucional" className="logo" unoptimized />
        </Link>
        <div className="admin-actions">
          {onLogout && <button type="button" className="button button-outline button-small" onClick={onLogout}>Sair</button>}
          <Link href={admin ? "/" : "/admin"} className="button button-outline">{admin ? "Portal do Cliente" : "Área Administrativa"}</Link>
        </div>
      </div>
    </header>
  );
}
