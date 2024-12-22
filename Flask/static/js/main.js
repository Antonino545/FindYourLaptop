// Function to fetch laptops based on selected categories
async function fetchLaptops(category1, category2) {
    // Show the loading spinner
    document.querySelector('.loading-spinner').style.display = 'block';

    // Concatenate dropdown values into the filename format
    const filename = `${category1}_${category2}`;

    try {
        // Make the request with the combined filename
        const response = await axios.post(`/data/${filename}`);
        const laptops = response.data;
        if (laptops == null) {
            const container = document.getElementById('laptopContainer');
            container.innerHTML = '';
            const card = document.createElement('div');
            card.classList.add('col-md-4', 'mb-4');
            const cardHTML = `
                <div class="card shadow-sm h-100">
                    <div class="card-header bg-primary text-white">
                        <h5 class="card-title mb-0">No laptops found</h5>
                    </div>
                </div>
            `;
            card.innerHTML = cardHTML;
            container.appendChild(card);
            return;
        }

        // Clear the container and add new laptops
        const container = document.getElementById('laptopContainer');
        container.innerHTML = '';

        laptops.forEach((laptop, index) => {
            const card = document.createElement('div');
            card.classList.add('col-md-4', 'mb-4'); // Same size for cards

            const cardHTML = `
                <div class="card shadow-sm h-100">
                    <div class="card-header bg-primary text-white">
                        <h5 class="card-title mb-0">${laptop.title}</h5>
                    </div>
                    <div class="card-body">
                        <div class="text-center mb-3">
                            <!-- Main image link (URL) -->
                             <a href="${laptop.images}" target="_blank"><img src="${laptop.images}" alt="Main Image"></a>
                        </div>

                     <ul class="list-group list-group-flush mt-3">
    <div class="row">
        <div class="col-12 col-md-6">
            <li class="list-group-item"><strong>Disk Capacity:</strong> ${laptop.DiskCapacity}</li>
            <li class="list-group-item"><strong>CPU:</strong> ${laptop.CPU}</li>
            <li class="list-group-item"><strong>GPU:</strong> ${laptop.GPU}</li>
            <li class="list-group-item"><strong>OS:</strong> ${laptop.OS}</li>
            <li class="list-group-item"><strong>Resolution:</strong> ${laptop.Resolution}</li>
            <li class="list-group-item"><strong>RAM:</strong> ${laptop.RAM} GB</li>
        </div>
        <div class="col-12 col-md-6">
            <li class="list-group-item"><strong>Screen Size:</strong> ${laptop.ScreenSize}"</li>
            <li class="list-group-item"><strong>Weight:</strong> ${laptop.ItemWeight}</li>
            <li class="list-group-item"><strong>Category:</strong> ${laptop.Classification}</li>
            <li class="list-group-item"><strong>Length:</strong> ${laptop.Length}</li>
            <li class="list-group-item"><strong>Width:</strong> ${laptop.Width}</li>
            <li class="list-group-item"><strong>Height:</strong> ${laptop.Height}</li>
            <li class="list-group-item"><strong>DedicatedGPU:</strong> ${laptop.DedicatedGPU}</li>
        </div>
    </div>
</ul>

                    </div>
                </div>
            `;

            card.innerHTML = cardHTML;
            container.appendChild(card);
        });
    } catch (error) {
        alert('Errore durante il caricamento dei dati.');
    } finally {
        // Hide the loading spinner after data is fetched
        document.querySelector('.loading-spinner').style.display = 'none';
    }
}

// Event listener for the submit button
document.addEventListener('DOMContentLoaded', function() {
    // Event listener for the submit button
    document.getElementById('submitBtn').addEventListener('click', function() {
        const selectedCategory1 = document.getElementById('headDropdown').value;
        const selectedCategory2 = document.getElementById('modfieDropdown').value;

        // Ensure both categories are selected and are different
        if (!selectedCategory1 || !selectedCategory2) {
            alert('Seleziona entrambe le categorie.');
            return;
        }
        if (selectedCategory1 === selectedCategory2) {
            alert('Seleziona due categorie diverse.');
            return;
        }
        const container = document.getElementById('laptopContainer');
        container.innerHTML = '';
        // Fetch laptops only if valid selections
        fetchLaptops(selectedCategory1, selectedCategory2);
    });
});