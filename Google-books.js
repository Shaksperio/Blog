document.addEventListener("DOMContentLoaded", function () {
    const GOOGLE_BOOKS_API = 'https://www.googleapis.com/books/v1/volumes?q=';
    
    // --- Funções de Ajuda ---

    // 1. Função que cria o card do livro (REVERTIDA PARA CRIAR APENAS OS DETALHES)
    // O JS agora cuida da imagem separadamente.
    function createBookCardDetails(info) {
        var card = document.createElement('div');
        // Usa uma classe que você pode estilizar para o bloco de texto/detalhes
        card.className = 'book-card-details-block'; 
        
        var details = document.createElement('div');
        details.className = 'book-card-details-only';
        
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

        if (info.authors) {
             var authorsItem = document.createElement('li');
             authorsItem.innerHTML = '<strong>Autor(es):</strong> ' + info.authors.join(', ');
             metadata.appendChild(authorsItem);
        }
        if (info.publishedDate) {
            var dateItem = document.createElement('li');
            dateItem.innerHTML = '<strong>Publicação:</strong> ' + info.publishedDate.substring(0, 4);
            metadata.appendChild(dateItem);
        }
        if (info.isbn) {
            var isbnItem = document.createElement('li');
            isbnItem.innerHTML = '<strong>ISBN:</strong> ' + info.isbn;
            metadata.appendChild(isbnItem);
        }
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
        card.appendChild(details);

        return card;
    }

    // 2. Função para buscar dados do livro na Google Books API (sem alterações funcionais)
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
                    // Tenta a melhor resolução de imagem
                    image: book.imageLinks?.extraLarge || book.imageLinks?.large || book.imageLinks?.thumbnail || book.imageLinks?.smallThumbnail, 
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

    // --- Lógica Principal (COM ALTERAÇÕES) ---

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

    // 2. Busca o livro e processa os dados
    fetchBookData(articleTitle).then(bookInfo => {
        if (!bookInfo) {
            console.warn('Processamento de busca falhou ou livro não encontrado na API.');
            return; 
        }
        
        // PARTE A: SUBSTITUIR A IMAGEM DE DESTAQUE DENTRO DO POST-BODY
        const featuredImageElement = postBody.querySelector('img'); // Pega a primeira imagem no corpo do post
        
        if (featuredImageElement &amp;&amp; bookInfo.image) {
            featuredImageElement.src = bookInfo.image;
            featuredImageElement.alt = bookInfo.title || featuredImageElement.alt;
            // Adiciona uma classe para estilização específica se necessário
            featuredImageElement.classList.add('book-cover-in-post'); 
            console.log('Imagem de destaque substituída pela capa do livro.');
        } else {
            console.warn('Primeira imagem no post-body não encontrada ou capa do livro indisponível.');
        }


        // PARTE B: INSERIR O RESTANTE DO CONTEÚDO (DETALHES)
        
        // 3. Busca títulos h2/h3 que contenham "Informações do Livro"
        var headings = postBody.querySelectorAll('h2, h3');
        var found = false;
        var regexInfoLivro = /^\s*informações do livro\s*[:;.\-–—]*/i; 

        headings.forEach(function (el) {
            var text = el.textContent.trim().replace(/\s+/g, ' ');
            if (regexInfoLivro.test(text)) {
                
                // NOVO: Cria apenas o card de DETALHES (sem a imagem, que já foi substituída)
                var card = createBookCardDetails({
                    title: bookInfo.title,
                    description: bookInfo.description,
                    authors: bookInfo.authors, 
                    publishedDate: bookInfo.publishedDate, 
                    isbn: bookInfo.isbn,
                    infoLink: bookInfo.infoLink
                });
                
                el.insertAdjacentElement('afterend', card);
                found = true;
            }
        });

        if (!found) {
            console.warn('Nenhum título "Informações do Livro" encontrado para inserir os detalhes.');
        }
    });
});
