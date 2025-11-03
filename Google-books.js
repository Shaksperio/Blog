document.addEventListener("DOMContentLoaded", function () {
    // URL base da Google Books API 
    const GOOGLE_BOOKS_API = 'https://www.googleapis.com/books/v1/volumes?q=';
    
    // --- Funções de Ajuda ---

    // 1. Função que cria o card do livro (AGORA COM METADADOS ADICIONAIS)
    function createBookCard(info) {
        var card = document.createElement('div');
        card.className = 'book-card-container'; 

        var img = document.createElement('img');
        img.src = info.image || 'https://via.placeholder.com/100x150?text=Livro';
        img.alt = info.title || 'Capa do livro';
        img.className = 'book-card-image';

        var details = document.createElement('div');
        details.className = 'book-card-details';
        
        var title = document.createElement('h4');
        title.textContent = info.title || 'Título desconhecido';
        title.className = 'book-card-title';

        var desc = document.createElement('p');
        desc.innerHTML = (info.description || 'Nenhuma descrição encontrada.').substring(0, 500) + '...'; 
        desc.className = 'book-card-description';

        details.appendChild(title);
        details.appendChild(desc);
        
        // Seção de Metadados (ISBN, Autor, Ano, Link)
        var metadata = document.createElement('ul');
        metadata.className = 'book-card-metadata';

        // Autor(es)
        if (info.authors) {
             var authorsItem = document.createElement('li');
             authorsItem.innerHTML = '<strong>Autor(es):</strong> ' + info.authors.join(', ');
             metadata.appendChild(authorsItem);
        }

        // Ano de Publicação
        if (info.publishedDate) {
            var dateItem = document.createElement('li');
            dateItem.innerHTML = '<strong>Publicação:</strong> ' + info.publishedDate.substring(0, 4);
            metadata.appendChild(dateItem);
        }

        // ISBN
        if (info.isbn) {
            var isbnItem = document.createElement('li');
            isbnItem.innerHTML = '<strong>ISBN:</strong> ' + info.isbn;
            metadata.appendChild(isbnItem);
        }
        
        // Link para Compra/Visualização
        if (info.infoLink) {
            var linkItem = document.createElement('li');
            var link = document.createElement('a');
            link.href = info.infoLink;
            link.textContent = 'Ver Detalhes/Comprar';
            link.target = '_blank';
            linkItem.appendChild(link);
            metadata.appendChild(linkItem);
        }

        details.appendChild(metadata); 
        card.appendChild(img);
        card.appendChild(details);

        return card;
    }

    // 2. Função para buscar dados do livro na Google Books API
    async function fetchBookData(queryTitle) {
        if (!queryTitle) return null;

        const safeQuery = encodeURIComponent(queryTitle.trim());
        const url = `${GOOGLE_BOOKS_API}${safeQuery}&amp;maxResults=1`; 

        try {
            const response = await fetch(url);
            if (!response.ok) {
                console.error('Erro na resposta da API (HTTP status):', response.statusText);
                return null;
            }
            const data = await response.json();

            if (data.items &amp;&amp; data.items.length > 0) {
                const book = data.items[0].volumeInfo;
                
                let isbnValue = '';
                if (book.industryIdentifiers) {
                    const isbn13 = book.industryIdentifiers.find(id => id.type === 'ISBN_13');
                    const isbn10 = book.industryIdentifiers.find(id => id.type === 'ISBN_10');
                    isbnValue = isbn13 ? isbn13.identifier : (isbn10 ? isbn10.identifier : '');
                }

                return {
                    title: book.title,
                    description: book.description,
                    image: book.imageLinks?.thumbnail || book.imageLinks?.smallThumbnail,
                    authors: book.authors, 
                    publishedDate: book.publishedDate, 
                    isbn: isbnValue,
                    infoLink: data.items[0].accessInfo?.webReaderLink || book.infoLink 
                };
            } else {
                 console.warn(`Nenhum livro encontrado na API para o título: ${queryTitle}`);
            }
        } catch (error) {
            console.error('Erro ao buscar dados do livro (catch):', error);
        }
        return null;
    }

    // --- Lógica Principal ---

    var postBody = document.querySelector('.post-body');
    const rawArticleTitle = "<data:blog.pageName/>".trim(); 
    
    // Lógica de Limpeza do Título:
    let articleTitle = rawArticleTitle
        .replace(/\s*\b(análise|resumo|enredo|guia|review|o menino que sobreviveu)\b\s*/gi, '')
        .replace(/[:—\s]+$/, '')
        .trim();
    
    if (articleTitle === "") {
        articleTitle = rawArticleTitle;
    }

    if (!postBody || !articleTitle || articleTitle === "") {
        console.warn('Não foi possível obter o corpo do post ou o título do artigo.');
        return;
    }

    // 2. BUSCA TÍTULOS H2/H3 QUE CONTENHAM "INFORMAÇÕES DO LIVRO"
    var headings = postBody.querySelectorAll('h2, h3');
    var found = false;
    // 💡 CORREÇÃO: Nova expressão regular para procurar "informações do livro"
    var regexInfoLivro = /^\s*informações do livro\s*[:;.\-–—]*/i; 

    // 3. Executa a busca e insere o card de forma assíncrona
    fetchBookData(articleTitle).then(bookInfo => {
        if (!bookInfo) {
            console.warn('Processamento de busca falhou ou livro não encontrado na API.');
            return; 
        }

        headings.forEach(function (el) {
            var text = el.textContent.trim().replace(/\s+/g, ' ');
            // Usa a nova expressão regular
            if (regexInfoLivro.test(text)) {
                var card = createBookCard(bookInfo);
                el.insertAdjacentElement('afterend', card);
                found = true;
            }
        });

        if (!found) {
            console.warn('Nenhum título "Informações do Livro" encontrado para inserir o card.');
        }
    });
});
