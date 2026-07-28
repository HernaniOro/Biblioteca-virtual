const STORAGE_KEY = "biblioteca-virtual:v2";

const emptyStore = {
  books: [],
  stacks: [],
  loans: [],
  wishlist: [],
  activity: []
};

const viewTitles = {
  overview: "Resumo",
  catalog: "Catalogo",
  scanner: "Codigo de barras",
  loans: "Emprestimos",
  wishlist: "Wishlist",
  stacks: "Pilhas"
};

const statusLabels = {
  available: "Disponivel",
  loaned: "Emprestado",
  reserved: "Reservado",
  wanted: "Desejado",
  researching: "Pesquisando",
  purchased: "Comprado",
  archived: "Arquivado",
  returned: "Devolvido"
};

const lookupSources = [
  "Open Library ISBN",
  "Open Library busca",
  "Google Books",
  "Crossref",
  "Internet Archive"
];

const detectorBarcodeFormats = [
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
  "code_128",
  "code_39",
  "code_93",
  "codabar",
  "itf",
  "pdf417"
];

const state = {
  view: "overview",
  query: "",
  stackId: "",
  status: "",
  scanner: {
    stream: null,
    detector: null,
    reader: null,
    engine: "",
    running: false,
    lastValue: "",
    canvas: document.createElement("canvas")
  }
};

let store = loadStore();

const byId = (id) => document.getElementById(id);
const todayISO = () => new Date().toISOString().slice(0, 10);

function cloneEmptyStore() {
  return JSON.parse(JSON.stringify(emptyStore));
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return cloneEmptyStore();
    }

    const parsed = JSON.parse(raw);

    return {
      books: Array.isArray(parsed.books) ? parsed.books : [],
      stacks: Array.isArray(parsed.stacks) ? parsed.stacks : [],
      loans: Array.isArray(parsed.loans) ? parsed.loans : [],
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      activity: Array.isArray(parsed.activity) ? parsed.activity : []
    };
  } catch {
    return cloneEmptyStore();
  }
}

function saveStore() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function uid(prefix) {
  const randomPart = crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return `${prefix}-${randomPart}`;
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function splitList(value = "") {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function cleanIsbn(value = "") {
  return value.replace(/[^0-9Xx]/g, "").toUpperCase();
}

function isLikelyIsbn(value = "") {
  const isbn = cleanIsbn(value);

  return isbn.length === 10 || isbn.length === 13;
}

function normalize(value = "") {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

function formatDate(value) {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(
    new Date(value)
  );
}

function stackById(id) {
  return store.stacks.find((stack) => stack.id === id);
}

function bookById(id) {
  return store.books.find((book) => book.id === id);
}

function activeLoans() {
  return store.loans.filter((loan) => loan.status !== "returned");
}

function filteredBooks() {
  return store.books.filter((book) => {
    const stack = stackById(book.stackId);
    const searchable = [
      book.title,
      book.author,
      book.code,
      book.notes,
      stack?.name,
      stack?.location,
      ...(book.tags || [])
    ].join(" ");
    const matchesQuery = normalize(searchable).includes(normalize(state.query));
    const matchesStack = !state.stackId || book.stackId === state.stackId;
    const matchesStatus = !state.status || book.status === state.status;

    return matchesQuery && matchesStack && matchesStatus;
  });
}

function addActivity(text) {
  store.activity = [
    { id: uid("activity"), text, createdAt: new Date().toISOString() },
    ...store.activity
  ].slice(0, 8);
}

function showToast(message) {
  const toast = byId("toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function buildBookSearchLinks(isbn) {
  const query = encodeURIComponent(`${isbn} livro`);

  return [
    ["Google", `https://www.google.com/search?q=${query}`],
    ["Google Books", `https://www.google.com/search?tbm=bks&q=${encodeURIComponent(isbn)}`],
    ["Open Library", `https://openlibrary.org/search?isbn=${encodeURIComponent(isbn)}`],
    ["Internet Archive", `https://archive.org/search?query=isbn%3A${encodeURIComponent(isbn)}`],
    ["WorldCat", `https://search.worldcat.org/search?q=bn%3A${encodeURIComponent(isbn)}`],
    ["ISBN Search", `https://www.isbnsearch.org/isbn/${encodeURIComponent(isbn)}`],
    ["Amazon BR", `https://www.amazon.com.br/s?k=${encodeURIComponent(isbn)}`],
    ["Estante Virtual", `https://www.estantevirtual.com.br/busca?q=${encodeURIComponent(isbn)}`]
  ];
}

function renderLookupLinks(isbn) {
  return `
    <div class="lookup-links">
      <p>Nao achei automaticamente. Tente abrir uma busca direta:</p>
      ${buildBookSearchLinks(isbn)
        .map(([label, url]) => `
          <a href="${url}" target="_blank" rel="noreferrer">${label}</a>
        `)
        .join("")}
    </div>
  `;
}

async function lookupBookByCode() {
  const form = byId("bookForm");
  const code = form.elements.code.value.trim();
  const isbn = cleanIsbn(code);
  const status = byId("lookupStatus");

  if (!isLikelyIsbn(isbn)) {
    status.textContent = "Use um ISBN-10 ou ISBN-13 para buscar informacoes automaticamente.";
    return;
  }

  const button = byId("lookupBookCode");
  const originalLabel = button.textContent;
  button.disabled = true;
  button.textContent = "Buscando...";
  status.textContent = `Consultando: ${lookupSources.join(", ")}...`;

  try {
    await lookupAndFillBookForm(isbn, { emptyMessage: "ISBN nao encontrado automaticamente. Voce pode preencher manualmente." });
  } catch {
    status.textContent = "Nao foi possivel consultar agora. Preencha manualmente ou tente depois.";
    showToast("Consulta indisponivel no momento.");
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
  }
}

async function lookupAndFillBookForm(isbn, options = {}) {
  const form = byId("bookForm");
  const status = byId("lookupStatus");
  const metadata = await lookupBookMetadata(isbn);

  if (!metadata) {
    status.innerHTML = renderLookupLinks(isbn);
    showToast(options.emptyMessage || "ISBN nao encontrado automaticamente. Voce pode preencher manualmente.");
    return false;
  }

  if (!form.elements.title.value && metadata.title) {
    form.elements.title.value = metadata.title;
  }

  if (!form.elements.author.value && metadata.authors.length) {
    form.elements.author.value = metadata.authors.join(", ");
  }

  const notes = [
    metadata.publishedDate ? `Publicacao: ${metadata.publishedDate}` : "",
    metadata.pageCount ? `Paginas: ${metadata.pageCount}` : "",
    metadata.publishers.length ? `Editora: ${metadata.publishers.join(", ")}` : "",
    metadata.source ? `Fonte: ${metadata.source}` : ""
  ].filter(Boolean);

  if (!form.elements.notes.value && notes.length) {
    form.elements.notes.value = notes.join("\n");
  }

  status.textContent = `Informacoes preenchidas via ${metadata.source}.`;
  showToast(options.successMessage || "Informacoes encontradas e preenchidas.");
  return true;
}

async function lookupBookMetadata(isbn) {
  const lookups = [
    lookupOpenLibraryByIsbn,
    lookupOpenLibrarySearch,
    lookupGoogleBooks,
    lookupCrossref,
    lookupInternetArchive
  ];

  for (const lookup of lookups) {
    const result = await lookup(isbn);

    if (result?.title) {
      return result;
    }
  }

  return null;
}

async function lookupOpenLibraryByIsbn(isbn) {
  const bookResponse = await fetch(`https://openlibrary.org/isbn/${isbn}.json`);

  if (!bookResponse.ok) {
    return null;
  }

  const book = await bookResponse.json();
  const authors = await lookupAuthors(book.authors || []);

  return {
    title: book.title || "",
    authors,
    publishedDate: book.publish_date || "",
    pageCount: book.number_of_pages || "",
    publishers: book.publishers || [],
    source: "Open Library"
  };
}

async function lookupOpenLibrarySearch(isbn) {
  const response = await fetch(`https://openlibrary.org/search.json?isbn=${isbn}`);

  if (!response.ok) {
    return null;
  }

  const result = await response.json();
  const book = result.docs?.[0];

  if (!book) {
    return null;
  }

  return {
    title: book.title || "",
    authors: book.author_name || [],
    publishedDate: book.first_publish_year ? String(book.first_publish_year) : "",
    pageCount: "",
    publishers: book.publisher ? book.publisher.slice(0, 3) : [],
    source: "Open Library"
  };
}

async function lookupGoogleBooks(isbn) {
  const response = await fetch(
    `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`
  );

  if (!response.ok) {
    return null;
  }

  const result = await response.json();
  const volume = result.items?.[0]?.volumeInfo;

  if (!volume) {
    return null;
  }

  return {
    title: volume.title || "",
    authors: volume.authors || [],
    publishedDate: volume.publishedDate || "",
    pageCount: volume.pageCount || "",
    publishers: volume.publisher ? [volume.publisher] : [],
    source: "Google Books"
  };
}

async function lookupCrossref(isbn) {
  const response = await fetch(
    `https://api.crossref.org/works?filter=isbn:${isbn}&rows=1`
  );

  if (!response.ok) {
    return null;
  }

  const result = await response.json();
  const item = result.message?.items?.[0];

  if (!item) {
    return null;
  }

  const authors = (item.author || [])
    .map((author) => [author.given, author.family].filter(Boolean).join(" "))
    .filter(Boolean);
  const publishedParts =
    item.published?.["date-parts"]?.[0] ||
    item["published-print"]?.["date-parts"]?.[0] ||
    item["published-online"]?.["date-parts"]?.[0] ||
    [];

  return {
    title: item.title?.[0] || "",
    authors,
    publishedDate: publishedParts.length ? publishedParts.join("-") : "",
    pageCount: "",
    publishers: item.publisher ? [item.publisher] : [],
    source: "Crossref"
  };
}

async function lookupInternetArchive(isbn) {
  const query = encodeURIComponent(`isbn:${isbn}`);
  const response = await fetch(
    `https://archive.org/advancedsearch.php?q=${query}&fl[]=title&fl[]=creator&fl[]=publisher&fl[]=date&rows=1&output=json`
  );

  if (!response.ok) {
    return null;
  }

  const result = await response.json();
  const item = result.response?.docs?.[0];

  if (!item) {
    return null;
  }

  return {
    title: item.title || "",
    authors: Array.isArray(item.creator) ? item.creator : [item.creator].filter(Boolean),
    publishedDate: item.date || "",
    pageCount: "",
    publishers: Array.isArray(item.publisher) ? item.publisher : [item.publisher].filter(Boolean),
    source: "Internet Archive"
  };
}

async function lookupAuthors(authors) {
  const authorKeys = authors
    .map((author) => author.key)
    .filter(Boolean)
    .slice(0, 4);

  const responses = await Promise.allSettled(
    authorKeys.map((key) => fetch(`https://openlibrary.org${key}.json`))
  );

  const payloads = await Promise.all(
    responses
      .filter((result) => result.status === "fulfilled" && result.value.ok)
      .map((result) => result.value.json())
  );

  return payloads
    .map((author) => author.name)
    .filter(Boolean);
}

function switchView(view) {
  state.view = view;
  byId("viewTitle").textContent = viewTitles[view] || "Biblioteca";

  document.querySelectorAll(".nav-item").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === view);
  });

  document.querySelectorAll(".view").forEach((section) => {
    section.classList.toggle("is-active", section.id === view);
  });
}

function renderMetrics() {
  const activeLoanCount = activeLoans().length;
  const overdueCount = activeLoans().filter((loan) => loan.dueAt < todayISO()).length;
  const wantedCount = store.wishlist.filter((item) => item.status !== "archived").length;
  const totalTags = new Set(store.books.flatMap((book) => book.tags || [])).size;
  const metrics = [
    ["Livros cadastrados", store.books.length],
    ["Disponiveis", store.books.filter((book) => book.status === "available").length],
    ["Emprestimos ativos", activeLoanCount],
    ["Atrasados", overdueCount],
    ["Wishlist aberta", wantedCount],
    ["Pilhas / tags", `${store.stacks.length} / ${totalTags}`]
  ];

  byId("metrics").innerHTML = metrics
    .map(([label, value]) => `
      <article class="metric">
        <span>${escapeHtml(label)}</span>
        <strong>${escapeHtml(value)}</strong>
      </article>
    `)
    .join("");
}

function renderNextActions() {
  const actions = [];

  if (store.stacks.length === 0) {
    actions.push({
      title: "Crie a primeira pilha fisica",
      body: "Mapeie uma estante, prateleira ou agrupamento real antes de organizar o catalogo.",
      action: "Nova pilha",
      view: "stacks"
    });
  }

  if (store.books.length === 0) {
    actions.push({
      title: "Cadastre o primeiro livro",
      body: "Use o formulario de desktop ou leia o codigo de barras/ISBN no celular para iniciar pelo codigo.",
      action: "Cadastrar livro",
      modal: "book"
    });
  }

  if (store.wishlist.length === 0) {
    actions.push({
      title: "Monte a wishlist",
      body: "Registre pedidos de compra e priorize o que deve entrar na biblioteca.",
      action: "Novo desejo",
      modal: "wishlist"
    });
  }

  if (actions.length === 0) {
    actions.push({
      title: "Operacao pronta para uso",
      body: "Continue alimentando o catalogo, registrando emprestimos e mantendo a wishlist atualizada.",
      action: "Ver catalogo",
      view: "catalog"
    });
  }

  byId("nextActions").innerHTML = actions
    .map((item) => `
      <article class="action-card">
        <div>
          <h4>${escapeHtml(item.title)}</h4>
          <p>${escapeHtml(item.body)}</p>
        </div>
        <button class="button secondary compact" type="button" data-action-view="${item.view || ""}" data-action-modal="${item.modal || ""}">
          ${escapeHtml(item.action)}
        </button>
      </article>
    `)
    .join("");
}

function renderActivity() {
  byId("recentActivity").innerHTML = store.activity.length
    ? store.activity
        .map((item) => `
          <article class="activity-item">
            <span>${formatDate(item.createdAt)}</span>
            <p>${escapeHtml(item.text)}</p>
          </article>
        `)
        .join("")
    : emptyState(
        "Nenhuma atividade registrada",
        "Assim que voce cadastrar livros, pilhas, wishlist ou emprestimos, o historico aparece aqui."
      );
}

function renderStackOptions() {
  const options = [
    `<option value="">Sem pilha definida</option>`,
    ...store.stacks.map((stack) => `
      <option value="${escapeHtml(stack.id)}">${escapeHtml(stack.name)}${stack.location ? ` - ${escapeHtml(stack.location)}` : ""}</option>
    `),
    `<option value="__new_stack">Criar nova pilha personalizada...</option>`
  ].join("");

  byId("stackFilter").innerHTML = `<option value="">Todas as pilhas</option>${store.stacks
    .map((stack) => `<option value="${escapeHtml(stack.id)}">${escapeHtml(stack.name)}</option>`)
    .join("")}`;

  document.querySelectorAll('select[name="stackId"]').forEach((select) => {
    const previousValue = select.value;
    select.innerHTML = options;
    select.value = previousValue;
  });
}

function renderBookOptions(selectedBookId = "") {
  const availableBooks = store.books.filter(
    (book) => book.status !== "loaned" || book.id === selectedBookId
  );
  const select = document.querySelector('#loanForm select[name="bookId"]');

  select.innerHTML = availableBooks.length
    ? availableBooks
        .map((book) => `<option value="${escapeHtml(book.id)}">${escapeHtml(book.title)}${book.code ? ` - ${escapeHtml(book.code)}` : ""}</option>`)
        .join("")
    : `<option value="">Nenhum livro disponivel</option>`;
  select.disabled = availableBooks.length === 0;
}

function renderBooks() {
  const books = filteredBooks();

  byId("booksList").innerHTML = books.length
    ? books
        .map((book) => {
          const stack = stackById(book.stackId);
          return `
            <article class="record">
              <div class="record-main">
                <div class="record-title">
                  <h4>${escapeHtml(book.title)}</h4>
                  <span class="status ${book.status}">${escapeHtml(statusLabels[book.status] || book.status)}</span>
                </div>
                <p>${escapeHtml(book.author || "Autor nao informado")}</p>
                <div class="meta">
                  ${book.code ? `<span class="pill code">${escapeHtml(book.code)}</span>` : ""}
                  <span class="pill">${stack ? escapeHtml(stack.name) : "Sem pilha"}</span>
                  ${stack?.location ? `<span class="pill">${escapeHtml(stack.location)}</span>` : ""}
                  ${(book.tags || []).map((tag) => `<span class="pill">${escapeHtml(tag)}</span>`).join("")}
                </div>
                ${book.notes ? `<p class="notes">${escapeHtml(book.notes)}</p>` : ""}
              </div>
              <div class="record-actions">
                <button class="button ghost compact" type="button" data-edit-book="${book.id}">Editar</button>
                <button class="button ghost compact danger" type="button" data-delete-book="${book.id}">Remover</button>
              </div>
            </article>
          `;
        })
        .join("")
    : emptyState(
        store.books.length === 0 ? "Catalogo vazio" : "Nenhum livro encontrado",
        store.books.length === 0
          ? "Cadastre livros manualmente no PC ou use o leitor mobile para iniciar pelo codigo."
          : "Ajuste a busca ou limpe os filtros para ver outros livros.",
        `<button class="button primary" type="button" data-open-book>Cadastrar livro</button>`
      );
}

function renderStacks() {
  byId("stacksList").innerHTML = store.stacks.length
    ? store.stacks
        .map((stack) => {
          const count = store.books.filter((book) => book.stackId === stack.id).length;
          return `
            <article class="record">
              <div class="record-main">
                <div class="record-title">
                  <h4>${escapeHtml(stack.name)}</h4>
                  <span class="count">${count} livro${count === 1 ? "" : "s"}</span>
                </div>
                <p>${escapeHtml(stack.location || "Local fisico nao informado")}</p>
                ${stack.description ? `<p class="notes">${escapeHtml(stack.description)}</p>` : ""}
                <div class="meta">
                  ${(stack.themes || []).map((theme) => `<span class="pill">${escapeHtml(theme)}</span>`).join("")}
                </div>
              </div>
              <div class="record-actions">
                <button class="button ghost compact" type="button" data-edit-stack="${stack.id}">Editar</button>
                <button class="button ghost compact danger" type="button" data-delete-stack="${stack.id}">Remover</button>
              </div>
            </article>
          `;
        })
        .join("")
    : emptyState(
        "Nenhuma pilha cadastrada",
        "Crie pilhas para representar a organizacao fisica real: estante, prateleira, sala ou caixa.",
        `<button class="button primary" type="button" id="emptyStackButton">Nova pilha</button>`
      );
}

function renderLoans() {
  const loans = activeLoans();

  byId("loansList").innerHTML = loans.length
    ? `
      <table>
        <thead>
          <tr>
            <th>Livro</th>
            <th>Pessoa</th>
            <th>Tipo</th>
            <th>Contato</th>
            <th>Prazo</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${loans
            .map((loan) => {
              const book = bookById(loan.bookId);
              const overdue = loan.dueAt < todayISO();
              return `
                <tr>
                  <td>${escapeHtml(book?.title || "Livro removido")}</td>
                  <td>${escapeHtml(loan.borrowerName)}</td>
                  <td>${loan.borrowerType === "internal" ? "Interna Tissage" : "Externa"}</td>
                  <td>${escapeHtml(loan.contact || "-")}</td>
                  <td><span class="status ${overdue ? "overdue" : "available"}">${formatDate(loan.dueAt)}</span></td>
                  <td>
                    <div class="table-actions">
                      <button class="button ghost compact" type="button" data-edit-loan="${loan.id}">Editar</button>
                      <button class="button ghost compact" type="button" data-return-loan="${loan.id}">Devolver</button>
                    </div>
                  </td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    `
    : emptyState(
        "Nenhum emprestimo ativo",
        store.books.length
          ? "Quando um livro sair da biblioteca, registre aqui para manter o controle de devolucao."
          : "Cadastre livros primeiro para registrar emprestimos.",
        store.books.length
          ? `<button class="button primary" type="button" id="emptyLoanButton">Novo emprestimo</button>`
          : ""
      );
}

function renderWishlist() {
  byId("wishlistList").innerHTML = store.wishlist.length
    ? store.wishlist
        .map((item) => `
          <article class="record">
            <div class="record-main">
              <div class="record-title">
                <h4>${escapeHtml(item.title)}</h4>
                <span class="status ${item.status}">${escapeHtml(statusLabels[item.status] || item.status)}</span>
              </div>
              <p>${escapeHtml(item.author || "Autor nao informado")}</p>
              <div class="meta">
                <span class="pill priority">${escapeHtml(item.priority)}</span>
                ${item.requestedBy ? `<span class="pill">${escapeHtml(item.requestedBy)}</span>` : ""}
              </div>
              ${item.reason ? `<p class="notes">${escapeHtml(item.reason)}</p>` : ""}
            </div>
            <div class="record-actions">
              <button class="button ghost compact" type="button" data-edit-wishlist="${item.id}">Editar</button>
              <button class="button ghost compact" type="button" data-promote-wishlist="${item.id}">Virou livro</button>
              <button class="button ghost compact danger" type="button" data-delete-wishlist="${item.id}">Remover</button>
            </div>
          </article>
        `)
        .join("")
    : emptyState(
        "Wishlist vazia",
        "Adicione pedidos de compra com prioridade, contexto e solicitante para apoiar proximas aquisicoes.",
        `<button class="button primary" type="button" data-open-wishlist>Novo desejo</button>`
      );
}

function renderScannerHint(message, tone = "") {
  byId("scannerState").className = `scanner-state ${tone}`;
  byId("scannerState").textContent = message;
}

function renderScanResult(value) {
  if (!value) {
    byId("scanResult").innerHTML = emptyState(
      "Nenhum codigo lido",
      "Aponte a camera para o codigo de barras/ISBN ou digite o codigo manualmente."
    );
    return;
  }

  const book = store.books.find((item) => normalize(item.code) === normalize(value));
  const isbn = cleanIsbn(value);
  const canLookup = isLikelyIsbn(isbn);

  byId("scanResult").innerHTML = book
    ? `
      <article class="scan-match">
        <span class="status ${book.status}">${escapeHtml(statusLabels[book.status])}</span>
        <h4>${escapeHtml(book.title)}</h4>
        <p>${escapeHtml(book.author || "Autor nao informado")}</p>
        <button class="button secondary compact" type="button" data-edit-book="${book.id}">Abrir cadastro</button>
      </article>
    `
    : `
      <article class="scan-match">
        <span class="status reserved">Novo codigo</span>
        <h4>${escapeHtml(value)}</h4>
        <p>${canLookup ? "Esse ISBN ainda nao existe no catalogo. Abra o cadastro para buscar e preencher automaticamente." : "Esse codigo ainda nao existe no catalogo."}</p>
        <button class="button primary compact" type="button" data-new-book-code="${escapeHtml(value)}" data-auto-lookup="${canLookup ? "true" : "false"}">
          ${canLookup ? "Buscar e cadastrar livro" : "Cadastrar livro com este codigo"}
        </button>
      </article>
    `;
}

function emptyState(title, body, action = "") {
  return `
    <div class="empty">
      <div class="empty-icon"></div>
      <h4>${escapeHtml(title)}</h4>
      <p>${escapeHtml(body)}</p>
      ${action}
    </div>
  `;
}

function render() {
  renderStackOptions();
  renderBookOptions();
  renderMetrics();
  renderNextActions();
  renderActivity();
  renderBooks();
  renderStacks();
  renderLoans();
  renderWishlist();
  renderScanResult(state.scanner.lastValue);
}

function openDialog(id) {
  byId(id).showModal();
}

function closeDialog(id) {
  byId(id).close();
}

function openBookDialog(book = null, code = "") {
  const form = byId("bookForm");
  form.reset();
  byId("newStackFields").hidden = true;
  byId("lookupStatus").textContent = "";
  byId("bookDialogTitle").textContent = book ? "Editar livro" : "Cadastrar livro";
  form.elements.id.value = book?.id || "";
  form.elements.title.value = book?.title || "";
  form.elements.author.value = book?.author || "";
  form.elements.code.value = book?.code || code || "";
  form.elements.stackId.value = book?.stackId || "";
  form.elements.status.value = book?.status || "available";
  form.elements.tags.value = (book?.tags || []).join(", ");
  form.elements.notes.value = book?.notes || "";
  openDialog("bookDialog");
}

async function openBookDialogFromCode(code, shouldLookup = false) {
  openBookDialog(null, code);

  const isbn = cleanIsbn(code);
  const status = byId("lookupStatus");

  if (!shouldLookup || !isLikelyIsbn(isbn)) {
    return;
  }

  status.textContent = `Codigo lido. Consultando: ${lookupSources.join(", ")}...`;

  try {
    await lookupAndFillBookForm(isbn, {
      successMessage: "Livro encontrado pelo codigo de barras e preenchido.",
      emptyMessage: "Nao encontrei esse ISBN automaticamente. O codigo ja ficou no cadastro para preencher manualmente."
    });
  } catch {
    status.textContent = "Nao foi possivel consultar agora. O codigo ja ficou no cadastro para preencher manualmente.";
    showToast("Consulta indisponivel no momento.");
  }
}

function openWishlistDialog(item = null) {
  const form = byId("wishlistForm");
  form.reset();
  byId("wishlistDialogTitle").textContent = item ? "Editar desejo" : "Novo desejo";
  form.elements.id.value = item?.id || "";
  form.elements.title.value = item?.title || "";
  form.elements.author.value = item?.author || "";
  form.elements.priority.value = item?.priority || "Media";
  form.elements.status.value = item?.status || "wanted";
  form.elements.requestedBy.value = item?.requestedBy || "";
  form.elements.reason.value = item?.reason || "";
  openDialog("wishlistDialog");
}

function openStackDialog(stack = null) {
  const form = byId("stackForm");
  form.reset();
  byId("stackDialogTitle").textContent = stack ? "Editar pilha" : "Nova pilha";
  form.elements.id.value = stack?.id || "";
  form.elements.name.value = stack?.name || "";
  form.elements.location.value = stack?.location || "";
  form.elements.themes.value = (stack?.themes || []).join(", ");
  form.elements.description.value = stack?.description || "";
  openDialog("stackDialog");
}

function openLoanDialog(loan = null) {
  if (!loan && !store.books.some((book) => book.status !== "loaned")) {
    showToast("Cadastre um livro disponivel antes de registrar emprestimo.");
    return;
  }

  const form = byId("loanForm");
  form.reset();
  byId("loanDialogTitle").textContent = loan ? "Editar emprestimo" : "Novo emprestimo";
  byId("loanSubmitButton").textContent = loan ? "Salvar emprestimo" : "Registrar emprestimo";
  renderBookOptions(loan?.bookId || "");

  if (loan) {
    form.elements.id.value = loan.id;
    form.elements.bookId.value = loan.bookId;
    form.elements.borrowerName.value = loan.borrowerName;
    form.elements.borrowerType.value = loan.borrowerType;
    form.elements.contact.value = loan.contact || "";
    form.elements.dueAt.value = loan.dueAt;
  } else {
    const dueAt = new Date();
    dueAt.setDate(dueAt.getDate() + 14);
    form.elements.id.value = "";
    form.elements.dueAt.value = dueAt.toISOString().slice(0, 10);
  }

  openDialog("loanDialog");
}

function saveBook(form) {
  const id = form.elements.id.value || uid("book");
  const existing = bookById(id);
  let stackId = form.elements.stackId.value;

  if (stackId === "__new_stack") {
    const stackName = form.elements.newStackName.value.trim();
    const stackLocation = form.elements.newStackLocation.value.trim();

    if (!stackName) {
      showToast("Informe o nome personalizado da pilha.");
      return;
    }

    const stack = {
      id: uid("stack"),
      name: stackName,
      location: stackLocation,
      themes: [],
      description: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    store.stacks.unshift(stack);
    stackId = stack.id;
    addActivity(`Pilha criada: ${stack.name}`);
  }

  const book = {
    id,
    title: form.elements.title.value.trim(),
    author: form.elements.author.value.trim(),
    code: form.elements.code.value.trim(),
    stackId,
    status: form.elements.status.value,
    tags: splitList(form.elements.tags.value),
    notes: form.elements.notes.value.trim(),
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (existing) {
    store.books = store.books.map((item) => (item.id === id ? book : item));
    addActivity(`Livro atualizado: ${book.title}`);
  } else {
    store.books.unshift(book);
    addActivity(`Livro cadastrado: ${book.title}`);
  }

  saveStore();
  render();
  closeDialog("bookDialog");
  showToast("Livro salvo.");
}

function saveWishlist(form) {
  const id = form.elements.id.value || uid("wish");
  const existing = store.wishlist.find((item) => item.id === id);
  const item = {
    id,
    title: form.elements.title.value.trim(),
    author: form.elements.author.value.trim(),
    priority: form.elements.priority.value,
    status: form.elements.status.value,
    requestedBy: form.elements.requestedBy.value.trim(),
    reason: form.elements.reason.value.trim(),
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (existing) {
    store.wishlist = store.wishlist.map((wish) => (wish.id === id ? item : wish));
    addActivity(`Wishlist atualizada: ${item.title}`);
  } else {
    store.wishlist.unshift(item);
    addActivity(`Wishlist adicionada: ${item.title}`);
  }

  saveStore();
  render();
  closeDialog("wishlistDialog");
  showToast("Wishlist atualizada.");
}

function saveStack(form) {
  const id = form.elements.id.value || uid("stack");
  const existing = stackById(id);
  const stack = {
    id,
    name: form.elements.name.value.trim(),
    location: form.elements.location.value.trim(),
    themes: splitList(form.elements.themes.value),
    description: form.elements.description.value.trim(),
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (existing) {
    store.stacks = store.stacks.map((item) => (item.id === id ? stack : item));
    addActivity(`Pilha atualizada: ${stack.name}`);
  } else {
    store.stacks.unshift(stack);
    addActivity(`Pilha criada: ${stack.name}`);
  }

  saveStore();
  render();
  closeDialog("stackDialog");
  showToast("Pilha salva.");
}

function saveLoan(form) {
  const existing = store.loans.find((loan) => loan.id === form.elements.id.value);
  const book = bookById(form.elements.bookId.value);

  if (!book) {
    showToast("Selecione um livro disponivel.");
    return;
  }

  const loan = {
    id: existing?.id || uid("loan"),
    bookId: book.id,
    borrowerName: form.elements.borrowerName.value.trim(),
    borrowerType: form.elements.borrowerType.value,
    contact: form.elements.contact.value.trim(),
    loanedAt: existing?.loanedAt || todayISO(),
    dueAt: form.elements.dueAt.value,
    status: existing?.status || "active",
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (existing) {
    store.loans = store.loans.map((item) => (item.id === existing.id ? loan : item));
  } else {
    store.loans.unshift(loan);
  }

  store.books = store.books.map((item) =>
    item.id === book.id || item.id === existing?.bookId
      ? {
          ...item,
          status: item.id === book.id ? "loaned" : "available",
          updatedAt: new Date().toISOString()
        }
      : item
  );
  addActivity(
    existing
      ? `Emprestimo atualizado: ${book.title} para ${loan.borrowerName}`
      : `Emprestimo registrado: ${book.title} para ${loan.borrowerName}`
  );
  saveStore();
  render();
  closeDialog("loanDialog");
  showToast(existing ? "Emprestimo atualizado." : "Emprestimo registrado.");
}

function deleteBook(id) {
  const book = bookById(id);
  store.books = store.books.filter((item) => item.id !== id);
  store.loans = store.loans.filter((loan) => loan.bookId !== id);
  addActivity(`Livro removido: ${book?.title || "sem titulo"}`);
  saveStore();
  render();
}

function deleteStack(id) {
  const stack = stackById(id);
  store.stacks = store.stacks.filter((item) => item.id !== id);
  store.books = store.books.map((book) =>
    book.stackId === id ? { ...book, stackId: "", updatedAt: new Date().toISOString() } : book
  );
  addActivity(`Pilha removida: ${stack?.name || "sem nome"}`);
  saveStore();
  render();
}

function deleteWishlist(id) {
  const item = store.wishlist.find((wish) => wish.id === id);
  store.wishlist = store.wishlist.filter((wish) => wish.id !== id);
  addActivity(`Wishlist removida: ${item?.title || "sem titulo"}`);
  saveStore();
  render();
}

function returnLoan(id) {
  const loan = store.loans.find((item) => item.id === id);

  if (!loan) {
    return;
  }

  store.loans = store.loans.map((item) =>
    item.id === id ? { ...item, status: "returned", returnedAt: todayISO() } : item
  );
  store.books = store.books.map((book) =>
    book.id === loan.bookId ? { ...book, status: "available", updatedAt: new Date().toISOString() } : book
  );
  addActivity(`Livro devolvido: ${bookById(loan.bookId)?.title || "sem titulo"}`);
  saveStore();
  render();
}

function promoteWishlist(id) {
  const item = store.wishlist.find((wish) => wish.id === id);

  if (!item) {
    return;
  }

  openBookDialog({
    title: item.title,
    author: item.author,
    status: "available",
    tags: [],
    notes: item.reason ? `Origem wishlist: ${item.reason}` : ""
  });
}

async function startScanner() {
  if (!navigator.mediaDevices?.getUserMedia) {
    renderScannerHint("Este navegador nao liberou acesso a camera. Use o campo manual.", "warning");
    return;
  }

  try {
    const formats = await supportedBarcodeDetectorFormats();

    if (formats.length > 0) {
      state.scanner.detector = new BarcodeDetector({ formats });
      state.scanner.engine = "BarcodeDetector";
      await startBarcodeDetectorScanner();
      return;
    }

    if (hasZxing()) {
      await startZxingScanner();
      return;
    }

    renderScannerHint("Leitor de codigo de barras indisponivel neste navegador. Use o codigo manual.", "warning");
  } catch {
    renderScannerHint("Nao foi possivel abrir a camera. Verifique permissoes ou use o codigo manual.", "warning");
  }
}

function stopScanner(options = {}) {
  state.scanner.running = false;

  if (state.scanner.reader) {
    state.scanner.reader.reset();
    state.scanner.reader = null;
  }

  if (state.scanner.stream) {
    state.scanner.stream.getTracks().forEach((track) => track.stop());
    state.scanner.stream = null;
  }

  byId("barcodeVideo").srcObject = null;
  state.scanner.detector = null;
  state.scanner.engine = "";

  if (!options.preserveHint) {
    renderScannerHint("Camera parada.", "");
  }
}

async function supportedBarcodeDetectorFormats() {
  if (!("BarcodeDetector" in window)) {
    return [];
  }

  try {
    if (typeof BarcodeDetector.getSupportedFormats !== "function") {
      return detectorBarcodeFormats;
    }

    const supported = await BarcodeDetector.getSupportedFormats();
    return detectorBarcodeFormats.filter((format) => supported.includes(format));
  } catch {
    return [];
  }
}

async function startBarcodeDetectorScanner() {
  state.scanner.stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "environment" },
    audio: false
  });

  byId("barcodeVideo").srcObject = state.scanner.stream;
  await byId("barcodeVideo").play();
  state.scanner.running = true;
  renderScannerHint("Camera ativa. Aponte para o codigo de barras/ISBN do livro.", "success");
  scanLoop();
}

function hasZxing() {
  return Boolean(window.ZXing?.BrowserMultiFormatReader);
}

async function startZxingScanner() {
  const zxing = window.ZXing;
  const hints = new Map();
  const possibleFormats = [
    zxing.BarcodeFormat.EAN_13,
    zxing.BarcodeFormat.EAN_8,
    zxing.BarcodeFormat.UPC_A,
    zxing.BarcodeFormat.UPC_E,
    zxing.BarcodeFormat.CODE_128,
    zxing.BarcodeFormat.CODE_39,
    zxing.BarcodeFormat.CODE_93,
    zxing.BarcodeFormat.CODABAR,
    zxing.BarcodeFormat.ITF,
    zxing.BarcodeFormat.PDF_417
  ].filter((format) => typeof format === "number");

  hints.set(zxing.DecodeHintType.POSSIBLE_FORMATS, possibleFormats);
  hints.set(zxing.DecodeHintType.TRY_HARDER, true);

  state.scanner.reader = new zxing.BrowserMultiFormatReader(hints, 350);
  state.scanner.engine = "ZXing";
  state.scanner.running = true;

  renderScannerHint("Camera ativa via ZXing. Aponte para o codigo de barras/ISBN do livro.", "success");

  await state.scanner.reader.decodeFromVideoDevice(null, byId("barcodeVideo"), (result) => {
    const value = result?.getText?.().trim() || "";

    if (!value || !state.scanner.running) {
      return;
    }

    handleScannedCode(value);
  });
}

async function scanLoop() {
  if (!state.scanner.running) {
    return;
  }

  try {
    const value = await scanWithBarcodeDetector();

    if (value) {
      handleScannedCode(value);
      return;
    }
  } catch {
    renderScannerHint("Falha ao ler o quadro da camera. Tente novamente ou use o fallback.", "warning");
  }

  requestAnimationFrame(scanLoop);
}

async function scanWithBarcodeDetector() {
  const codes = await state.scanner.detector.detect(byId("barcodeVideo"));

  return codes[0]?.rawValue?.trim() || "";
}

function handleScannedCode(value) {
  state.scanner.lastValue = value;
  renderScanResult(value);
  renderScannerHint(`Codigo lido: ${value}`, "success");
  stopScanner({ preserveHint: true });

  const book = store.books.find((item) => normalize(item.code) === normalize(value));

  if (!book && isLikelyIsbn(cleanIsbn(value))) {
    openBookDialogFromCode(value, true);
  }
}

function exportData() {
  const blob = new Blob([JSON.stringify(store, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `biblioteca-virtual-${todayISO()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function bindEvents() {
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.addEventListener("click", () => switchView(button.dataset.view));
  });

  byId("search").addEventListener("input", (event) => {
    state.query = event.target.value;
    renderBooks();
    renderMetrics();
  });

  byId("stackFilter").addEventListener("change", (event) => {
    state.stackId = event.target.value;
    renderBooks();
  });

  byId("statusFilter").addEventListener("change", (event) => {
    state.status = event.target.value;
    renderBooks();
  });

  byId("bookForm").elements.stackId.addEventListener("change", (event) => {
    byId("newStackFields").hidden = event.target.value !== "__new_stack";
  });

  document.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (target.matches("[data-open-book]") || target.id === "openBookDialog") {
      openBookDialog();
    }

    if (target.matches("[data-open-wishlist]") || target.id === "openWishlistDialog") {
      openWishlistDialog();
    }

    if (target.id === "openStackDialog" || target.id === "emptyStackButton") {
      openStackDialog();
    }

    if (target.id === "openLoanDialog" || target.id === "emptyLoanButton") {
      openLoanDialog();
    }

    if (target.dataset.closeDialog) {
      closeDialog(target.dataset.closeDialog);
    }

    if (target.dataset.editBook) {
      openBookDialog(bookById(target.dataset.editBook));
    }

    if (target.dataset.deleteBook && confirm("Remover este livro do catalogo?")) {
      deleteBook(target.dataset.deleteBook);
    }

    if (target.dataset.editStack) {
      openStackDialog(stackById(target.dataset.editStack));
    }

    if (target.dataset.deleteStack && confirm("Remover esta pilha? Os livros ficarao sem pilha definida.")) {
      deleteStack(target.dataset.deleteStack);
    }

    if (target.dataset.editWishlist) {
      openWishlistDialog(store.wishlist.find((item) => item.id === target.dataset.editWishlist));
    }

    if (target.dataset.deleteWishlist && confirm("Remover este item da wishlist?")) {
      deleteWishlist(target.dataset.deleteWishlist);
    }

    if (target.dataset.promoteWishlist) {
      promoteWishlist(target.dataset.promoteWishlist);
    }

    if (target.dataset.editLoan) {
      openLoanDialog(store.loans.find((loan) => loan.id === target.dataset.editLoan));
    }

    if (target.dataset.returnLoan) {
      returnLoan(target.dataset.returnLoan);
    }

    if (target.dataset.newBookCode) {
      openBookDialogFromCode(target.dataset.newBookCode, target.dataset.autoLookup === "true");
    }

    if (target.dataset.actionView) {
      switchView(target.dataset.actionView);
    }

    if (target.dataset.actionModal === "book") {
      openBookDialog();
    }

    if (target.dataset.actionModal === "wishlist") {
      openWishlistDialog();
    }
  });

  byId("bookForm").addEventListener("submit", (event) => {
    event.preventDefault();
    saveBook(event.currentTarget);
  });

  byId("wishlistForm").addEventListener("submit", (event) => {
    event.preventDefault();
    saveWishlist(event.currentTarget);
  });

  byId("stackForm").addEventListener("submit", (event) => {
    event.preventDefault();
    saveStack(event.currentTarget);
  });

  byId("loanForm").addEventListener("submit", (event) => {
    event.preventDefault();
    saveLoan(event.currentTarget);
  });

  byId("manualCodeForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const value = byId("manualCode").value.trim();

    if (!value) {
      return;
    }

    handleScannedCode(value);
  });

  byId("startScanner").addEventListener("click", startScanner);
  byId("stopScanner").addEventListener("click", stopScanner);
  byId("exportData").addEventListener("click", exportData);
  byId("lookupBookCode").addEventListener("click", lookupBookByCode);
}

bindEvents();
render();
renderScannerHint("Abra a camera em um celular compativel ou use o codigo manual.", "");
