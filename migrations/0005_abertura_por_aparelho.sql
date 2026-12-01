-- Fotos da abertura por aparelho.
--
-- Uma foto pode ficar ótima no celular (que mostra a foto inteira, em pé, no
-- topo) e ruim no notebook (que corta a foto numa faixa do lado direito, da
-- altura da tela). Agora cada foto diz em quais aparelhos ela entra.
--
-- Tudo começa ligado: o site continua exatamente como estava até o Stewer
-- mudar alguma coisa no painel.
ALTER TABLE slides ADD COLUMN no_notebook INTEGER NOT NULL DEFAULT 1 CHECK (no_notebook IN (0, 1));
ALTER TABLE slides ADD COLUMN no_tablet   INTEGER NOT NULL DEFAULT 1 CHECK (no_tablet IN (0, 1));
ALTER TABLE slides ADD COLUMN no_celular  INTEGER NOT NULL DEFAULT 1 CHECK (no_celular IN (0, 1));
