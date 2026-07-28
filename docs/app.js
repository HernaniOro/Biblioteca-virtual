const stacks = [
  {
    id: "stack-product",
    name: "Produto e Estrategia",
    location: "Estante A / Prateleira 1",
    themes: ["produto", "discovery", "estrategia"],
    description: "Livros para descoberta, gestao de produto e tomada de decisao."
  },
  {
    id: "stack-engineering",
    name: "Engenharia",
    location: "Estante B / Prateleira 2",
    themes: ["arquitetura", "software", "dados"],
    description: "Base tecnica para arquitetura, desenvolvimento e operacao."
  },
  {
    id: "stack-culture",
    name: "Cultura e Gestao",
    location: "Estante C / Prateleira 1",
    themes: ["lideranca", "pessoas", "operacoes"],
    description: "Referencias para lideranca, organizacao e trabalho em equipe."
  }
];

const books = [
  {
    id: "book-inspired",
    title: "Inspired",
    author: "Marty Cagan",
    stackId: "stack-product",
    tags: ["produto", "discovery"],
    availability: "available"
  },
  {
    id: "book-clean-architecture",
    title: "Clean Architecture",
    author: "Robert C. Martin",
    stackId: "stack-engineering",
    tags: ["arquitetura", "software"],
    availability: "loaned"
  },
  {
    id: "book-team-topologies",
    title: "Team Topologies",
    author: "Matthew Skelton e Manuel Pais",
    stackId: "stack-culture",
    tags: ["times", "organizacao"],
    availability: "available"
  }
];

const borrowers = [
  {
    id: "borrower-internal",
    name: "Pessoa interna Tissage",
    type: "Interna",
    organization: "Tissage"
  },
  {
    id: "borrower-external",
    name: "Pessoa parceira externa",
    type: "Externa",
    organization: "Parceiro"
  }
];

const loans = [
  {
    id: "loan-clean-architecture",
    bookId: "book-clean-architecture",
    borrowerId: "borrower-internal",
    loanedAt: "2026-07-21",
    dueAt: "2026-08-04"
  }
];

const wishlist = [
  {
    id: "wishlist-ai-engineering",
    title: "AI Engineering",
    author: "Chip Huyen",
    requestedBy: "Time de Produto",
    priority: "Alta",
    reason: "Apoiar evolucao futura de sugestoes por IA."
  }
];

const state = {
  view: "overview",
  query: "",
  stackId: "",
  availability: ""
};

const byId = (id) => document.getElementById(id);
const stackById = (id) => stacks.find((stack) => stack.id === id);
const bookById = (id) => books.find((book) => book.id === id);
const borrowerById = (id) => borrowers.find((borrower) => borrower.id === id);

function normalize(value) {
  return value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

function matchesSearchBook(book) {
  const stack = stackById(book.stackId);
  const haystack = [
    book.title,
    book.author,
    stack?.name,
    stack?.location,
    ...book.tags
  ].join(" ");

  return normalize(haystack).includes(normalize(state.query));
}

function filteredBooks() {
  return books.filter((book) => {
    const matchesStack = !state.stackId || book.stackId === state.stackId;
    const matchesAvailability =
      !state.availability || book.availability === state.availability;

    return matchesSearchBook(book) && matchesStack && matchesAvailability;
  });
}

function renderMetrics() {
  const visibleBooks = filteredBooks();
  const totalTags = new Set(books.flatMap((book) => book.tags)).size;
  const metrics = [
    ["Livros no catalogo", visibleBooks.length],
    ["Disponiveis", visibleBooks.filter((book) => book.availability === "available").length],
    ["Emprestados", visibleBooks.filter((book) => book.availability === "loaned").length],
    ["Pilhas fisicas", stacks.length],
    ["Tags independentes", totalTags],
    ["Wishlist", wishlist.length]
  ];

  byId("metrics").innerHTML = metrics
    .map(([label, value]) => `<article class="metric"><span>${label}</span><strong>${value}</strong></article>`)
    .join("");
}

function renderBooks() {
  const visibleBooks = filteredBooks();

  byId("books").innerHTML = visibleBooks.length
    ? visibleBooks.map((book) => {
        const stack = stackById(book.stackId);
        const statusClass = book.availability === "available" ? "success" : "warning";
        const status = book.availability === "available" ? "Disponivel" : "Emprestado";

        return `
          <article class="card">
            <h3>${book.title}</h3>
            <p>${book.author}</p>
            <div class="meta">
              <span class="pill">${stack.name}</span>
              <span class="pill">${stack.location}</span>
              <span class="pill ${statusClass}">${status}</span>
              ${book.tags.map((tag) => `<span class="pill">${tag}</span>`).join("")}
            </div>
          </article>
        `;
      }).join("")
    : `<p class="empty">Nenhum livro encontrado com os filtros atuais.</p>`;
}

function renderStacks() {
  byId("stacksList").innerHTML = stacks.map((stack) => {
    const stackBooks = books.filter((book) => book.stackId === stack.id);

    return `
      <article class="card">
        <h3>${stack.name}</h3>
        <p>${stack.description}</p>
        <div class="meta">
          <span class="pill">${stack.location}</span>
          <span class="pill">${stackBooks.length} livros</span>
          ${stack.themes.map((theme) => `<span class="pill">${theme}</span>`).join("")}
        </div>
      </article>
    `;
  }).join("");
}

function renderLoans() {
  byId("loansList").innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Livro</th>
          <th>Pessoa</th>
          <th>Tipo</th>
          <th>Retirada</th>
          <th>Prazo</th>
        </tr>
      </thead>
      <tbody>
        ${loans.map((loan) => {
          const book = bookById(loan.bookId);
          const borrower = borrowerById(loan.borrowerId);

          return `
            <tr>
              <td>${book.title}</td>
              <td>${borrower.name}<br><small>${borrower.organization}</small></td>
              <td>${borrower.type}</td>
              <td>${formatDate(loan.loanedAt)}</td>
              <td>${formatDate(loan.dueAt)}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;
}

function renderWishlist() {
  byId("wishlistList").innerHTML = wishlist.map((item) => `
    <article class="card">
      <h3>${item.title}</h3>
      <p>${item.author}</p>
      <div class="meta">
        <span class="pill warning">Prioridade ${item.priority}</span>
        <span class="pill">${item.requestedBy}</span>
      </div>
      <p>${item.reason}</p>
    </article>
  `).join("");
}

function formatDate(value) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(value));
}

function renderStackFilter() {
  byId("stackFilter").insertAdjacentHTML(
    "beforeend",
    stacks.map((stack) => `<option value="${stack.id}">${stack.name}</option>`).join("")
  );
}

function bindEvents() {
  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => {
      state.view = button.dataset.view;
      document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("is-active", tab === button));
      document.querySelectorAll(".view").forEach((view) => view.classList.toggle("is-active", view.id === state.view));
    });
  });

  byId("search").addEventListener("input", (event) => {
    state.query = event.target.value;
    render();
  });

  byId("stackFilter").addEventListener("change", (event) => {
    state.stackId = event.target.value;
    render();
  });

  byId("availabilityFilter").addEventListener("change", (event) => {
    state.availability = event.target.value;
    render();
  });
}

function render() {
  renderMetrics();
  renderBooks();
}

renderStackFilter();
bindEvents();
renderMetrics();
renderBooks();
renderStacks();
renderLoans();
renderWishlist();
