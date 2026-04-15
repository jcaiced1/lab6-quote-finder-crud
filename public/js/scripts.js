const authorLinks = document.querySelectorAll(".author-link");

for (const authorLink of authorLinks) {
  authorLink.addEventListener("click", getAuthorInfo);
}

async function getAuthorInfo(event) {
  event.preventDefault();

  const myModal = new bootstrap.Modal(document.getElementById("authorModal"));
  myModal.show();

  const url = `/api/author/${this.id}`;
  const response = await fetch(url);
  const data = await response.json();
  const author = data[0];
  const authorInfo = document.querySelector("#authorInfo");

  if (!author) {
    authorInfo.innerHTML = "<p>Author not found.</p>";
    return;
  }

  authorInfo.innerHTML = `<h2>${author.firstName} ${author.lastName}</h2>`;
  authorInfo.innerHTML += `<img src="${author.portrait}" width="200" alt="${author.firstName} ${author.lastName} portrait"><br>`;
  authorInfo.innerHTML += `<p><strong>Date of Birth:</strong> ${formatDate(author.dob)}</p>`;
  authorInfo.innerHTML += `<p><strong>Date of Death:</strong> ${formatDate(author.dod)}</p>`;
  authorInfo.innerHTML += `<p><strong>Sex:</strong> ${author.sex}</p>`;
  authorInfo.innerHTML += `<p><strong>Profession:</strong> ${author.profession}</p>`;
  authorInfo.innerHTML += `<p><strong>Country:</strong> ${author.country}</p>`;
  authorInfo.innerHTML += `<p><strong>Biography:</strong> ${author.biography}</p>`;
}

function formatDate(value) {
  if (!value) {
    return "N/A";
  }

  const text = String(value);
  if (text.length >= 10) {
    return text.slice(0, 10);
  }

  return text;
}
