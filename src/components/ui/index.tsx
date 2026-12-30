import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { LuArrowLeft } from 'react-icons/lu';
import { Link, type LinkProps } from 'react-router';
import { useGoBack } from '../../hooks/useBackNavigation';
import styles from './ui.module.css';

export { styles as ui };

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonStyle {
  variant?: Variant;
  block?: boolean;
}

const buttonClass = ({ variant = 'primary', block }: ButtonStyle, className?: string) =>
  cx(styles.button, styles[variant], block && styles.block, className);

export function Button({
  variant,
  block,
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyle) {
  return <button type={type} className={buttonClass({ variant, block }, className)} {...props} />;
}

export function ButtonLink({ variant, block, className, ...props }: LinkProps & ButtonStyle) {
  return <Link className={buttonClass({ variant, block }, className)} {...props} />;
}

export function IconButton({
  label,
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type={type}
      className={cx(styles.iconButton, className)}
      aria-label={label}
      title={label}
      {...props}
    />
  );
}

export function IconLink({ label, ...props }: LinkProps & { label: string }) {
  return <Link className={styles.iconButton} aria-label={label} title={label} {...props} />;
}

export function Chip({
  pressed,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean }) {
  return (
    <button
      type="button"
      className={cx(styles.chip, className)}
      aria-pressed={pressed}
      {...props}
    />
  );
}

/** A radio or checkbox that looks like a chip, for use in forms */
export function ChoiceChip({
  children,
  type = 'radio',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { children: ReactNode }) {
  return (
    <label className={styles.chip}>
      <input type={type} {...props} />
      {children}
    </label>
  );
}

function BackButton({ fallback }: { fallback: string }) {
  const goBack = useGoBack(fallback);
  return (
    <IconButton label="Back" onClick={goBack}>
      <LuArrowLeft />
    </IconButton>
  );
}

interface HeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: string;
  actions?: ReactNode;
}

export function Header({ title, subtitle, back, actions }: HeaderProps) {
  return (
    <header className={styles.header}>
      {back && <BackButton fallback={back} />}
      <div className={styles.headerTitle}>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        <h1>{title}</h1>
      </div>
      {actions && <div className={styles.headerActions}>{actions}</div>}
    </header>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed in as children
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
    </label>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className={styles.empty}>
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export function Spinner() {
  return <div className={styles.spinner} role="status" aria-label="Loading" />;
}
