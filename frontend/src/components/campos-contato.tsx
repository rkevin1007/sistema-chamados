import clsx from "clsx";
import { formatarTelefone } from "@/lib/format";
import { classeCampo } from "./ui";

// Telefone e endereço, iguais no cadastro, em "Sua conta" e na tela de usuários do admin.

type Props = { valor: string; aoMudar: (valor: string) => void; opcional?: boolean };

const Opcional = () => <span className="font-normal text-suave">(opcional)</span>;

/** Vai se formatando enquanto a pessoa digita: (11) 98765-4321. */
export function CampoTelefone({ valor, aoMudar, opcional }: Props) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">Telefone {opcional && <Opcional />}</span>
      <input
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        required={!opcional}
        value={formatarTelefone(valor)}
        onChange={(e) => aoMudar(e.target.value)}
        pattern="\(\d{2}\) \d{4,5}-\d{4}"
        title="Com DDD, por exemplo (11) 98765-4321"
        placeholder="(11) 98765-4321"
        className={classeCampo}
      />
    </label>
  );
}

export function CampoEndereco({ valor, aoMudar, opcional }: Props) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">Endereço {opcional && <Opcional />}</span>
      <textarea
        rows={2}
        required={!opcional}
        minLength={10}
        maxLength={300}
        autoComplete="street-address"
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder="Rua, número, complemento e bairro"
        className={clsx(classeCampo, "h-auto! resize-none py-2.5")}
      />
    </label>
  );
}
