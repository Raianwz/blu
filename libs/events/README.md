# Eventos sazonais

Cada evento fica em uma pasta própria. O Halloween, primeiro visual sazonal do
Blû, reúne em `halloween/` seu CSS, JavaScript, testes, ícones e cursores.
As integrações antigas com a redefinição de preferências e o pop-out ficam em
`halloween/archieved/halloween-app.js`. O evento não é carregado pelo Blû atual; a regra
de calendário de 2026 e o painel de novidades antigo estão preservados na pasta
do Halloween para uma eventual reativação.
`vice-city/` contém o estudo de cores para novembro e uma intro opcional.
Digite ↑ ↑ ↓ ↓ ← → ← → B A fora dos campos de texto para ativar ou desativar
o tema nesta página. A intro começa antes da troca de tema, que ocorre 500 ms
depois. Ela traça o logo de `assets/icons/blu.svg`, preenche as cores em 7
segundos e pode ser pulada por clique ou tecla. O Halloween tem
prioridade se as duas classes estiverem presentes. `vice-city/icons/blu-vice-city.svg`
é o favicon e o logo da janela Sobre enquanto o tema está ativo. A intro toca
`vice-city/sounds/ViceCity.ogg` quando o navegador permite áudio; pulá-la
fecha a tela imediatamente e reduz o som por 250 ms.
Ao desativar o tema, o logo original aparece sobre o azul do Blû por 2 segundos.
A busca `#BlûViceCity19` mostra dez espaços com parte da sequência; cada tecla correta revela e acende
um espaço. Um erro
aparece em vermelho e reinicia a pista após 2 segundos.
Em telas de toque, os dez símbolos já aparecem e devem ser tocados na ordem.
Ao completar a sequência, a busca é limpa na ativação e na desativação do tema.
O estado do tema fica em `blu:settings["vice-city"]` (`on` ou `off`) e é
restaurado após recarregar a página, sem repetir a intro.
De 16/11 até 30/11/2026 às 11h de Brasília, o rádio experimental aparece
somente se o tema estiver ativo e a primeira faixa em `rd.blu.rwz.app/vice-city/`
estiver acessível. Um clique inicia a playlist em ordem aleatória e 15% de
volume; o painel oferece anterior, reproduzir/pausar, próxima e volume.
Título, artista e álbum vêm das tags ID3 quando o R2 permite sua leitura pelo
navegador; o nome do arquivo substitui um título ausente. Fora do período ou
sem áudio, o rádio não aparece. Para testar antes da abertura em localhost,
use `?radio-preview=1`.
Nesse teste local, a ordem das faixas permanece a original.
As músicas ficam no R2 e não entram no cache do PWA.
O domínio público precisa entregar os MP3 diretamente, sem desafio da Cloudflare;
uma resposta `403` com `Cf-Mitigated: challenge` impede o carregamento no player.
Para exibir as tags ID3, o bucket `radioblu` precisa de uma política CORS para
`GET` com `Range` liberado nas origens `https://blu.rwz.app`,
`http://localhost:5500` e `http://127.0.0.1:5500`. Sem essa política o som
continua funcionando, mas o navegador mostra o nome do arquivo.
O tema Vice City se encerra automaticamente em 30/11/2026 às 12h de Brasília:
a preferência salva é desligada e novas ativações são bloqueadas. Para quem
estiver com o tema aberto nesse horário, a saída começa no próximo clique ou
tecla, permitindo que o navegador reproduza a música. O logo de néon se apaga em
6 segundos. O logo azul do Blû aparece no fim, antes da transição de saída
de 2 segundos. Ao voltar ao Blû normal, `vice-city/sounds/ocarina.ogg` toca
uma vez a 12% do volume e começa uma neve leve por 30 segundos. A neve não é
exibida quando o usuário prefere movimento reduzido. Um toast com o símbolo da
Triforce pergunta “Uma ocarina? O tempo está mudando...”; ele dura até 30 segundos e fecha ao clique.
Para testar a saída antes da data,
abra `/?vice-end=true` e clique em “Iniciar saída com som”; esse clique libera a
reprodução nos navegadores que bloqueiam áudio automático. A prévia funciona
mesmo com o tema desligado e, se ele
estiver ativo, também desliga sua preferência salva.
Para testar o mesmo gatilho do encerramento real sem o botão de prévia, use
`/?vice-end=demo`: a primeira interação com a interface inicia a saída e o som.
Após o encerramento, buscar
`#BlûViceCity19` mostra apenas “Nenhum resultado… procure em Leonida.” até
30/11/2026 às 23h59, horário de Brasília. A partir de 01/12, a busca volta à
resposta comum. Os dois parâmetros de prévia seguem o mesmo limite para essa
mensagem.
O cursor temático aparece ao fim da intro ou quando ela é pulada. Após cinco
minutos sem interação com o Blû, o logo VI substitui a seta até o próximo clique.
Ele pode reaparecer após dois minutos de inatividade. Sair do tema remove o
cursor; recarregar a página reinicia o prazo da primeira aparição.

O tema de Natal fica disponível em 30/11/2026 às 13h de Brasília. Ele é ativado
manualmente em Configurações ou pelo aviso no What's New; a escolha é salva em
`blu:settings["christmas"]`. A paleta padrão Natal Clássico usa vermelho vinho
nos botões públicos, verde pinheiro nos privados, dourado quente nos botões
padrão e tons de creme no modo claro. Cabeçalhos, menus, foco e ações seguem o
acabamento dos eventos sazonais sem alterar cores personalizadas dos botões.
Enquanto o tema estiver ativo, `christmas/icons/blu-christmas.svg` aparece no
favicon e na janela Sobre; ao desligá-lo, o ícone padrão retorna.

O menu Configurações oferece os estilos Clássico, Noite Feliz, Inverno, Chocolate e
Árvore de Natal. A escolha fica em `blu:settings["christmasPalette"]` e muda o
fundo da página, as cores de visibilidade dos botões e a paleta das seções nos
modos claro e escuro. O menu mantém o visual natalino e as cores personalizadas
dos botões permanecem intactas. Três cores de detalhe se alternam nas seções e
aparecem na linha lateral, no contador, nas ações do cabeçalho e no hover; o
botão Nova Seção acompanha a paleta escolhida.
No estilo Árvore de Natal, cada cópia bem-sucedida de um botão acende uma das
oito luzes de uma pequena árvore. Quando todas acendem, ativam os cursores Tree
e Glover por três minutos corridos; as luzes começam a piscar devagar após 30
segundos. Novas cópias não prolongam esse prazo. Os cursores medem 24 × 24 px. Trocar de estilo
oculta a árvore e restaura o cursor normal; ao voltar antes do prazo, as luzes
continuam acesas. Desligar o tema ou recarregar reinicia a árvore.
No estilo Noite Feliz, nove estrelas cintilam em ritmos diferentes durante a neve.
Cada cópia bem-sucedida faz uma estrela cadente cruzar brevemente o fundo.
No estilo Chocolate, a xícara fica visível e começa a soltar vapor após cinco
minutos sem interação. O vapor para quando a atividade volta e abre uma área sem
nevasca ao redor da xícara enquanto está ativo. A xícara sobe acima das
notificações ou muda de lado quando falta espaço. Ambos os detalhes
são apenas visuais e não bloqueiam cliques.
Em localhost, `?steam=true` mostra o vapor imediatamente com o estilo Chocolate
ativo. Pode ser combinado com `&nevasca=true`; após uma interação, volta a valer
a espera normal de cinco minutos. O atalho não funciona em produção.
No estilo Inverno, a neve cai um pouco mais rápido, para 30 segundos após a
interação e pode voltar após um minuto sem uso. A
nevasca pode começar após sete minutos sem interação. Enquanto neva, até dois
botões visíveis de seções abertas ganham geada aos poucos e em ordem aleatória.
Ao copiar, a geada derrete sem atrasar a cópia e não passa para outro botão.
Quando chega a nevasca, todos os botões das seções abertas congelam; uma cópia
descongela apenas o botão usado. A
geada some ao terminar a neve, trocar de estilo ou desligar o tema.
Após três minutos sem uso, o Inverno mostra os cursores de neve em 24 × 24 px.
Eles também aparecem durante a nevasca. A primeira interação inicia três minutos
corridos até o cursor normal voltar; nos 30 segundos finais ele pisca. Cliques
seguintes não prolongam esse prazo.

A neve discreta começa ao ativar o tema e permanece por dois minutos, mesmo
durante interações. Depois, pode reaparecer após dois minutos de inatividade
(um minuto no Inverno);
uma interação a encerra após um minuto. Desativar o tema remove a neve e os
temporizadores imediatamente. A neve não aparece em abas ocultas nem com
movimento reduzido.
Após 15 minutos de inatividade contínua (sete no Inverno), uma nevasca cobre a área abaixo
da barra superior e pausa a animação da neve discreta. O mouse abre trilhas na neve; após a primeira interação, a
camada desaparece gradualmente em três minutos. Ocultar a aba ou desligar o
tema remove a nevasca imediatamente.
Para testar a nevasca em um segundo com o tema de Natal ativo, use
`/?nevasca=true` em localhost. O atalho não funciona em produção.

Para testar antes da data, abra
`/?christmas-preview=1` em localhost: a página simula o Vice City encerrado sem
alterar sua preferência salva e libera o botão de Natal apenas nessa prévia local.
O What's New apresenta apenas Busca avançada e Tema de Natal; antes das 13h, o
aviso de Natal informa o horário de abertura, e depois oferece o atalho para ativar.

Ao adicionar outro evento, carregue os arquivos necessários no `index.html` e
no `js/loader.js`. Se ele precisar funcionar no PWA sem rede, inclua seus
arquivos no `APP_SHELL` de `js/service-worker.js` e atualize a versão do cache.

Os caminhos em CSS são relativos ao próprio arquivo CSS. Referências criadas
por JavaScript usam caminhos a partir da raiz do site.
