import Image from 'next/image';
import Link from 'next/link';
import logo from '../assets/logo.svg';

export default function Header() {
  return (
    <header className="site-header">
      <div className="shell header-content">
        <Link href="/" aria-label="Página inicial">
          <Image src={logo} alt="Logo institucional" className="logo" unoptimized />
        </Link>
        <Link href="/admin" className="button button-outline">Área Administrativa</Link>
      </div>
    </header>
  );
}
