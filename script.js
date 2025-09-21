// --- Navigation Logic ---
const navLinks = document.querySelectorAll('nav a, .nav-link');
const pages = document.querySelectorAll('.page');
const mainNavLinks = document.querySelectorAll('header nav a');

const showPage = (pageId) => {
    pages.forEach(page => {
        page.classList.add('hidden');
    });
    const activePage = document.getElementById(pageId);
    if (activePage) {
        activePage.classList.remove('hidden');
    }
    
    mainNavLinks.forEach(link => {
        link.classList.remove('active');
        if(link.dataset.target === pageId) {
            link.classList.add('active');
        }
    });
};

navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = e.currentTarget.dataset.target;
        showPage(targetId);
    });
});

// --- Booking App Logic ---
document.addEventListener('DOMContentLoaded', () => {
    // --- Configuration ---
    const API_BASE_URL = 'http://localhost:3000';

    // --- DOM Elements ---
    const bookingForm = document.getElementById('bookingForm');
    const bookingsListContainer = document.getElementById('bookingsListContainer');
    const loadingState = document.getElementById('loadingState');
    const emptyState = document.getElementById('emptyState');
    const messageToast = document.getElementById('messageToast');
    const confirmationModal = document.getElementById('confirmationModal');
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const checkinInput = document.getElementById('checkin');
    const checkoutInput = document.getElementById('checkout');
    
    let bookingIdToCancel = null;

    // --- UI Helper Functions ---
    const renderBookings = (bookings) => {
        if(!loadingState || !bookingsListContainer) return; // Guard clause
        loadingState.classList.add('hidden');
        bookingsListContainer.querySelectorAll('.booking-item').forEach(item => item.remove());

        if (!bookings || bookings.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            bookings.forEach(b => {
                const checkinDate = new Date(b.checkin_date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
                const checkoutDate = new Date(b.checkout_date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

                const card = document.createElement('div');
                card.className = 'booking-item bg-gray-50 p-4 rounded-lg border border-gray-200 flex justify-between items-center';
                card.innerHTML = `
                    <div class="flex-grow">
                        <p class="font-bold text-gray-800">${b.name}</p>
                        <p class="text-sm text-gray-600">${b.email}</p>
                        <p class="text-sm font-semibold text-indigo-600 mt-1">${b.room_type || 'N/A'}</p>
                        <p class="text-sm text-gray-500 mt-2">${checkinDate} &rarr; ${checkoutDate}</p>
                    </div>
                    <button data-id="${b.id}" class="cancel-btn flex-shrink-0 text-red-500 hover:text-red-700 font-medium py-1 px-3 rounded-md hover:bg-red-100">Cancel</button>
                `;
                bookingsListContainer.appendChild(card);
            });
        }
    };
    
    const showMessage = (message, isError = false) => {
        const toast = document.createElement('div');
        toast.className = `toast ${isError ? 'bg-red-500' : 'bg-green-500'} text-white font-bold py-2 px-4 rounded-lg shadow-lg`;
        toast.innerText = message;
        messageToast.innerHTML = '';
        messageToast.appendChild(toast);
    };

    const showConfirmationModal = (bookingId) => {
        bookingIdToCancel = bookingId;
        confirmationModal.classList.remove('hidden');
    };

    const hideConfirmationModal = () => {
        bookingIdToCancel = null;
        confirmationModal.classList.add('hidden');
    };

    // --- API Calls ---
    const fetchBookings = async () => {
        console.log("CLIENT LOG: Attempting to fetch bookings...");
        try {
            const response = await fetch(`${API_BASE_URL}/bookings`);
            if (!response.ok) {
                const errorResult = await response.json().catch(() => ({ message: 'Failed to parse server error.' }));
                throw new Error(errorResult.message || 'Failed to load bookings.');
            }
            const bookings = await response.json();
            console.log("CLIENT LOG: Successfully fetched bookings.", bookings);
            renderBookings(bookings);
        } catch (error) {
            console.error("CLIENT ERROR: Fetching bookings failed.", error);
            showMessage(error.message, true);
            if(loadingState) loadingState.classList.add('hidden');
            if(emptyState) {
                emptyState.classList.remove('hidden');
                emptyState.querySelector('h3').innerText = "Could not connect to server";
            }
        }
    };

    const handleAddBooking = async (event) => {
        event.preventDefault();
        const bookingData = {
            name: bookingForm.name.value.trim(),
            email: bookingForm.email.value.trim(),
            room_type: bookingForm.roomType.value,
            checkin: bookingForm.checkin.value,
            checkout: bookingForm.checkout.value,
        };

        console.log("CLIENT LOG: Sending booking data to server:", bookingData);

        if (new Date(bookingData.checkout) <= new Date(bookingData.checkin)) {
            return showMessage("Check-out date must be after the check-in date.", true);
        }

        try {
            const response = await fetch(`${API_BASE_URL}/book`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bookingData),
            });
            
            const result = await response.json();
            if (!response.ok) {
                 throw new Error(result.message || 'Failed to create booking.');
            }

            console.log("CLIENT LOG: Server responded with success.", result);
            showMessage(result.message || 'Booking successful!');
            bookingForm.reset();
            setMinDates();
            fetchBookings();
        } catch (error) {
            console.error("CLIENT ERROR: Adding booking failed.", error);
            showMessage(error.message, true);
        }
    };

    const handleDeleteBooking = async () => {
        if (!bookingIdToCancel) return;
        try {
            const response = await fetch(`${API_BASE_URL}/cancel/${bookingIdToCancel}`, { method: 'DELETE' });
            const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'Failed to cancel booking.');
            showMessage(result.message || "Booking cancelled.");
            fetchBookings();
        } catch (error) {
            console.error("CLIENT ERROR: Cancelling booking failed.", error);
            showMessage(error.message, true);
        } finally {
            hideConfirmationModal();
        }
    };
    
    const setMinDates = () => {
        if(!checkinInput || !checkoutInput) return; // Guard clause
        const today = new Date().toISOString().split('T')[0];
        checkinInput.setAttribute('min', today);
        checkoutInput.setAttribute('min', today);
    };

    // --- Event Listeners ---
    if(bookingForm) bookingForm.addEventListener('submit', handleAddBooking);
    
    if(bookingsListContainer) {
        bookingsListContainer.addEventListener('click', (event) => {
            const cancelButton = event.target.closest('.cancel-btn');
            if (cancelButton) {
                showConfirmationModal(cancelButton.dataset.id);
            }
        });
    }
    
    if(checkinInput) {
         checkinInput.addEventListener('change', () => {
            if (checkoutInput.value && checkoutInput.value < checkinInput.value) {
                checkoutInput.value = checkinInput.value;
            }
            checkoutInput.min = checkinInput.value;
        });
    }
   
    if(closeModalBtn) closeModalBtn.addEventListener('click', hideConfirmationModal);
    if(confirmCancelBtn) confirmCancelBtn.addEventListener('click', handleDeleteBooking);
    
    // --- Initial Load ---
    setMinDates();
    fetchBookings();
});

// Show the home page by default
showPage('home-page');

