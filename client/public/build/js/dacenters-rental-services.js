var defaultFirstCity = "";
var curretnCulture = "";
var cityId = 0;
var isRental = false;
var serviceId = 0;
var currentLat = "";
var currentLong = "";
var currentPage = 0;
var pageSize = 0;
var tab = 1;
var isLocationOn = 0;
var isShowAll = false;
var activeLoaderRequests = 0;
// true only on pages that render <input id="includeAllCenters" value="1"> (Vehicle DAC services page)
var includeAllCenters = false;

// Performance instrumentation helper
var dacentersRentalPerformance = {
    generateRequestId: function() {
        return 'rental-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    },
    logPerformance: function(phase, duration, metadata) {
        var logEntry = {
            component: 'dacenters-rental-services',
            phase: phase,
            duration_ms: duration,
            timestamp: new Date().toISOString(),
            metadata: metadata || {}
        };
        console.log('[DAC-Rental Perf]', JSON.stringify(logEntry));
    },
    logTurnstile: function(phase, duration, metadata) {
        var logEntry = {
            component: 'turnstile-client',
            phase: phase,
            duration_ms: duration,
            timestamp: new Date().toISOString(),
            metadata: metadata || {}
        };
        console.log('[Turnstile Client]', JSON.stringify(logEntry));
    }
};

document.addEventListener("DOMContentLoaded", function () {
    currentPage = 1;
    pageSize = 3;

    curretnCulture = $("#currentLanguage").val();
    $(".no-access-found").removeClass("d-flex");
    $(".no-access-found").addClass("d-none");

    currentLat = 24.7254539;
    currentLong = 46.4921862;
    isRental = false;
    includeAllCenters = $('#includeAllCenters').val() === '1';

    decideDACService(parseInt($('#firstCategoryForRentalServices').val()));

    navigator.geolocation.getCurrentPosition(
        function (position) {
            currentLat = position.coords.latitude;
            currentLong = position.coords.longitude;
            isLocationOn = 1;
            fetchCities();
        },
        function (error) {
            fetchCities();
            isLocationOn = 0;
            console.error("Error getting location:", error);
        }
    );

    $(document).on('change', '.cities-list', function (event) {
        event.preventDefault();
        var cityId = $(this).val();
        var requestId = dacentersRentalPerformance.generateRequestId();
        var flowStart = performance.now();

        currentPage = 1;
        pageSize = 3;
        isShowAll = false;

        dacentersRentalPerformance.logPerformance('cities-list-change-start', 0, {
            requestId: requestId,
            cityId: cityId,
            tab: tab
        });

        fetchCenters(cityId, requestId, flowStart);
    });


    $(document).on('click', '.show-more-assessment-centers', function (e) {
        e.preventDefault();
        var tabContainer = $(`#service-pane-${tab}`);
        var cityId = tabContainer.find('.cities-list').val() || 0;
        var requestId = dacentersRentalPerformance.generateRequestId();
        var flowStart = performance.now();

        dacentersRentalPerformance.logPerformance('show-more-click-start', 0, {
            requestId: requestId,
            cityId: cityId,
            tab: tab,
            currentPage: currentPage
        });

        fetchCenters(cityId, requestId, flowStart);
    });


    $(document).on('click', '#showAllCenters', function (e) {
        e.preventDefault();

        isShowAll = true;
        currentPage = 1;

        var totalCount = parseInt($(`#service-pane-${tab} #AssessmentCentersCount`).val());

        if (!isNaN(totalCount)) {
            pageSize = totalCount;
        }

        var tabContainer = $(`#service-pane-${tab}`);
        var cityId = tabContainer.find('.cities-list').val() || 0;
        var requestId = dacentersRentalPerformance.generateRequestId();
        var flowStart = performance.now();

        dacentersRentalPerformance.logPerformance('show-all-click-start', 0, {
            requestId: requestId,
            cityId: cityId,
            tab: tab,
            totalCount: totalCount,
            pageSize: pageSize
        });

        fetchCenters(cityId, requestId, flowStart);
    });

});

function decideDACService(daServiceId) {
    if (daServiceId == 1) {serviceId = 0; isRental = parseInt($('#isRentalPage').val()) == 1 ? true : false; }
    else if (daServiceId == 2) {

        serviceId = 1;
        isRental = false;
    }
    else if (daServiceId == 3) {
        serviceId = 2;
        isRental = false;
    }
}
//function switchTab(clicked, count, serviceType) {
//    var chk = tab;
//    $(`#service-pane-${tab}`).find('#AssessmentCentersCount').remove();
//    var showMore = $(`#service-pane-${tab} #showMoreAssessmentCenters`);
//    showMore.css("display", "none");

//    tab = count;
//    var showMoreNewTab = $(`#service-pane-${tab} #showMoreAssessmentCenters`);
//    showMoreNewTab.css("display", "none");
//    document
//        .querySelectorAll(".step-tab")
//        .forEach((tab) => tab.classList.remove("active"));
//    clicked.classList.add("active");

//    const tabs = document.querySelectorAll(".tabpanel");

//    tabs.forEach((tab) => {
//        tab.style.display = "none";

//    });

//    const targetTab = document.querySelector(`#service-pane-${count}`);
//    if (targetTab) {
//        targetTab.style.display = "block";

//        decideDACService(serviceType);
//        currentPage = 1;
//        fetchCities();
//    }
//}
function switchTab(clicked, count, serviceType) {
    var chk = tab;

    $(`#service-pane-${tab}`).find('#AssessmentCentersCount').remove();

    var showMore = $(`#service-pane-${tab} #showMoreAssessmentCenters`);
    showMore.css("display", "none");

    tab = count;

    var showMoreNewTab = $(`#service-pane-${tab} #showMoreAssessmentCenters`);
    showMoreNewTab.css("display", "none");

    document
        .querySelectorAll(".step-tab")
        .forEach((tab) => tab.classList.remove("active"));

    clicked.classList.add("active");

    decideDACService(serviceType);

    currentPage = 1;
    fetchCities();
}
function fetchCities() {
    var requestId = dacentersRentalPerformance.generateRequestId();
    var flowStart = performance.now();

    dacentersRentalPerformance.logPerformance('fetch-cities-start', 0, {
        requestId: requestId,
        culture: curretnCulture,
        isRental: isRental,
        serviceId: serviceId
    });

    showLoader();

    var fetchStart = performance.now();
    fetch(`/umbraco/surface/DamageAssessmentCenters/GetDamageAssessmentCentersCities?culture=${curretnCulture}&isRental=${isRental}&serviceId=${serviceId}&cityId=${cityId}&clat=${currentLat}&clong=${currentLong}&isLocationOn=${isLocationOn}&includeAllCenters=${includeAllCenters}`, {
        headers: {
            'X-Request-Id': requestId
        }
    }).then(response => {
        var fetchEnd = performance.now();
        dacentersRentalPerformance.logPerformance('fetch-cities-network', fetchEnd - fetchStart, {
            requestId: requestId,
            status: response.status,
            ok: response.ok
        });

        if (!response.ok) {
            console.log(response);
            throw new Error("Failed fetching Centers");
        }
        return response.text();
    }).then(function (res) {
        var domUpdateStart = performance.now();
        var showMore = $(`#service-pane-${tab} #showMoreAssessmentCenters`);
        var visibleTab = $(`#service-pane-${tab} .cities-list`);
        visibleTab.html(res);
        var domUpdateEnd = performance.now();

        dacentersRentalPerformance.logPerformance('fetch-cities-dom-update', domUpdateEnd - domUpdateStart, {
            requestId: requestId,
            elementsUpdated: 1
        });

        defaultFirstCity = parseInt($(`#service-pane-${tab} .cities-list`).val());

        fetchCenters(defaultFirstCity, requestId, flowStart);

    }).catch(error => {
        dacentersRentalPerformance.logPerformance('fetch-cities-error', performance.now() - flowStart, {
            requestId: requestId,
            error: error.message
        });
        console.error("Error: ", error);
    })
        .finally(() => {
            hideLoader();
            var flowEnd = performance.now();
            dacentersRentalPerformance.logPerformance('fetch-cities-complete', flowEnd - flowStart, {
                requestId: requestId
            });
        });
}


function fetchCenters(cityPassed, requestId, flowStart) {
    // Generate request ID if not provided (e.g., when called from geolocation init)
    if (!requestId) {
        requestId = dacentersRentalPerformance.generateRequestId();
    }
    if (!flowStart) {
        flowStart = performance.now();
    }

    dacentersRentalPerformance.logPerformance('fetch-centers-start', 0, {
        requestId: requestId,
        cityPassed: cityPassed,
        culture: curretnCulture,
        isRental: isRental,
        serviceId: serviceId,
        pageSize: pageSize,
        page: currentPage
    });

    let url = `/umbraco/surface/DamageAssessmentCenters/GetDamageAssessmentCenter?culture=${curretnCulture}&clat=${currentLat}&clong=${currentLong}&isRental=${isRental}&serviceId=${serviceId}&pageSize=${pageSize}&page=${currentPage}&cityId=${cityPassed}&isLocationOn=${isLocationOn}&includeAllCenters=${includeAllCenters}`;
    showLoader();

    var fetchStart = performance.now();
    fetch(url, {
        headers: {
            'X-Request-Id': requestId
        }
    }).then(response => {
        var fetchEnd = performance.now();
        dacentersRentalPerformance.logPerformance('fetch-centers-network', fetchEnd - fetchStart, {
            requestId: requestId,
            status: response.status,
            ok: response.ok,
            cityId: cityPassed
        });

        if (!response.ok) {
            var showMore = $(`#service-pane-${tab} #showMoreAssessmentCenters`);
            var visibleTab = $(`#service-pane-${tab} #damageAssessmentCenterslist`);
            visibleTab.html('');
            $(".no-access-found").removeClass("d-none");
            $(".no-access-found").addClass("d-flex");
            showMore.css("display", "none");
            return;
        }
        return response.text();
    }).then(function (res) {
        var domUpdateStart = performance.now();
        var showMore = $(`#service-pane-${tab} #showMoreAssessmentCenters`);
        var visibleTab = $(`#service-pane-${tab} #damageAssessmentCenterslist`);

        if (!res || res.trim() === '') {
            visibleTab.html('');
            $(".no-access-found").removeClass("d-none");
            $(".no-access-found").addClass("d-flex");
            showMore.css("display", "none");
            return;
        }

        if (currentPage == 1 || isShowAll)
            visibleTab.html(res);
        else
            visibleTab.append(res);

        var totalCenters = $(`#service-pane-${tab} #AssessmentCentersCount`).val();
        if (totalCenters == '0' || totalCenters == undefined) {
            visibleTab.html('');
            $(".no-access-found").removeClass("d-none");
            $(".no-access-found").addClass("d-flex");
            showMore.css("display", "none");
        }
        else {
            $(".no-access-found").addClass("d-none");
            $(".no-access-found").removeClass("d-flex");

            if (currentPage * pageSize >= parseInt(totalCenters) || res == '') {
                showMore.css("display", "none");
                if (isShowAll) {
                    $("#showAllCenters").css("display", "none");
                    isShowAll = false;
                }

            }
            else {
                showMore.css("display", "inline-flex");
            }
        }

        var domUpdateEnd = performance.now();
        dacentersRentalPerformance.logPerformance('fetch-centers-dom-update', domUpdateEnd - domUpdateStart, {
            requestId: requestId,
            elementsUpdated: 1,
            totalCenters: totalCenters
        });

        currentPage++;

    }).catch(error => {
        dacentersRentalPerformance.logPerformance('fetch-centers-error', performance.now() - flowStart, {
            requestId: requestId,
            error: error.message
        });
        console.error("Error: ", error);
    })
        .finally(() => {
            hideLoader();
            var flowEnd = performance.now();
            dacentersRentalPerformance.logPerformance('fetch-centers-complete', flowEnd - flowStart, {
                requestId: requestId,
                flowType: 'centers-fetch'
            });
        });       
}



//getLocation();
//function getLocation() {
//    if (navigator.geolocation) {
//        navigator.geolocation.getCurrentPosition(success, error);
//    } else {
//         alert("Geolocation is not supported by this browser.");
//    }
//}

//function success(position) {
//    currentLat = position.coords.latitude;
//    currentLong = position.coords.longitude;
//    fetchCenters(defaultFirstCity);
//}

//function error() {
//    switch (error.code) {
//        case error.PERMISSION_DENIED:
//            alert("User denied the request for Geolocation")
//            break;
//        case error.POSITION_UNAVAILABLE:
//            alert("Location information is unavailable")
//            break;
//        case error.TIMEOUT:
//            alert("The request to get user location timed out")
//            break;
//        case error.UNKNOWN_ERROR:
//            alert("An unknown error occurred")
//            break;
//    }
//    fetchCenters(defaultFirstCity);
//}
