
var defaultFirstCity = "";
var curretnCulture = "";
var isRental = false;
var serviceId = 0;
var currentLat = "";
var currentLong = "";
var currentPage = 0;
var pageSize = 0;
var tab = 1;
var isLocationOn = 0;
var isShowAll = false;
// This script is loaded only on the Home page, which must list every DA center (rental and non-rental).
var includeAllCenters = true;

var damageAssessmentCentersPerformance = {
    requestId: null,
    flowStartTime: null,

    generateRequestId: function() {
        return 'DAC-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    },

    logPerformance: function(operation, startTime, endTime, data) {
        var duration = endTime - startTime;
        var msg = 'DAC_PERF | ' + operation + ' | Duration: ' + duration.toFixed(2) + 'ms | ReqId: ' + this.requestId;
        if (data) {
            msg += ' | ' + JSON.stringify(data).substring(0, 100);
        }
        console.log(msg);
        return duration;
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
    serviceId = 0;

    navigator.geolocation.getCurrentPosition(
        function (position) {
            currentLat = position.coords.latitude;
            currentLong = position.coords.longitude;
            isLocationOn = 1;
            console.log("Location ON:", isLocationOn);
            fetchCities();

        },
        function (error) {
            currentLat = 24.7254539;
            currentLong = 46.4921862;
            isLocationOn = 0;
            console.log("Location OFF:", isLocationOn);
            fetchCities();
        }
    );
    if (navigator.permissions) {
        navigator.permissions.query({ name: "geolocation" }).then(function (permissionStatus) {

            permissionStatus.onchange = function () {
                refreshAssessmentCenters();
            };

        });
    }

    $(document).on('change', '.cities-list', function (event) {
        event.preventDefault();
        var cityId = $(this).val();
        currentPage = 1;
        pageSize = 3;
        isShowAll = false;
        $("#showAllCenters").show();
        $("#showMoreAssessmentCenters").show();

        damageAssessmentCentersPerformance.requestId = damageAssessmentCentersPerformance.generateRequestId();
        damageAssessmentCentersPerformance.flowStartTime = performance.now();
        console.log('DAC_FLOW_START | CityDropdownChange | ReqId: ' + damageAssessmentCentersPerformance.requestId);

        fetchCenters(cityId);
    });


    $(document).on('click', '.show-more-assessment-centers', function (e) {
        e.preventDefault();
        var cityId = $('#citySelectDropdown').val() || 0;
        fetchCenters(cityId);
    });

    $(document).on('click', '#showAllCenters', function (e) {
        e.preventDefault();
        isShowAll = true;
        currentPage = 1;
        var totalCount = parseInt($('#AssessmentCentersCount').val());
        if (!isNaN(totalCount)) {
            pageSize = totalCount;
        }
        var cityId = $('#citySelectDropdown').val() || 0;
        fetchCenters(cityId);
    });


});


function fetchCities() {

    var fetchCitiesStart = performance.now();
    console.log('DAC_STEP | FetchCities_Started | ReqId: ' + damageAssessmentCentersPerformance.requestId);

    fetch(`/umbraco/surface/DamageAssessmentCenters/GetDamageAssessmentCentersCities?culture=${curretnCulture}&isRental=${isRental}&serviceId=${serviceId}&cityId=0&clat=${currentLat}&clong=${currentLong}&isLocationOn=${isLocationOn}&includeAllCenters=${includeAllCenters}`, {
        headers: {
            'X-Request-Id': damageAssessmentCentersPerformance.requestId
        }
    }).then(response => {
        var fetchEnd = performance.now();
        damageAssessmentCentersPerformance.logPerformance('FetchCities_NetworkRequest', fetchCitiesStart, fetchEnd, {statusCode: response.status});

        if (!response.ok) {
            console.log(response);
            throw new Error("Failed fetching Centers");
        }
        return response.text();
    }).then(function (res) {
        var parseStart = performance.now();

        const elements = document.getElementsByClassName('cities-list');
        const visibleElements = $('.cities-list').filter(function () {
            return $(this).css('display') !== 'none';

        });

        visibleElements[0].innerHTML = res;

        defaultFirstCity = parseInt($("#citySelectDropdown").val());

        var parseEnd = performance.now();
        damageAssessmentCentersPerformance.logPerformance('FetchCities_DOMUpdate', parseStart, parseEnd, {citiesRendered: visibleElements.length});

        fetchCenters(defaultFirstCity);

    }).catch(error => console.error("Error: ", error));

}

function refreshAssessmentCenters() {

    currentPage = 1;
    pageSize = 3;
    isShowAll = false;

    $("#showAllCenters").show();
    $("#showMoreAssessmentCenters").show();

    $("#damageAssessmentCenterslist").empty();

    navigator.geolocation.getCurrentPosition(
        function (position) {

            currentLat = position.coords.latitude;
            currentLong = position.coords.longitude;
            isLocationOn = 1;

            fetchCities();
        },
        function () {

            currentLat = 24.7254539;
            currentLong = 46.4921862;
            isLocationOn = 0;

            fetchCities();
        }
    );
}

function fetchCenters(cityPassed) {
    var fetchCentersStart = performance.now();
    console.log('DAC_STEP | FetchCenters_Started | CityId: ' + cityPassed + ' | ReqId: ' + damageAssessmentCentersPerformance.requestId);

    let url = `/umbraco/surface/DamageAssessmentCenters/GetDamageAssessmentCenter?culture=${curretnCulture}&clat=${currentLat}&clong=${currentLong}&isRental=${isRental}&serviceId=${serviceId}&pageSize=${pageSize}&page=${currentPage}&cityId=${cityPassed}&isLocationOn=${isLocationOn}&includeAllCenters=${includeAllCenters}`;

    fetch(url, {
        headers: {
            'X-Request-Id': damageAssessmentCentersPerformance.requestId
        }
    }).then(response => {
        var fetchEnd = performance.now();
        damageAssessmentCentersPerformance.logPerformance('FetchCenters_NetworkRequest', fetchCentersStart, fetchEnd, {statusCode: response.status});

        if (!response.ok) {
            $(".no-access-found").removeClass("d-none");
            $(".no-access-found").addClass("d-flex");
            throw new Error("Failed fetching cities");
        }
        return response.text();
    }).then(function (res) {
        var domUpdateStart = performance.now();

        if (document.querySelectorAll(".tabpanel").length == 0) {
            if (currentPage == 1 || isShowAll)
                $("#damageAssessmentCenterslist").html(res);

            else
                $("#damageAssessmentCenterslist").append(res);

        }

        if ($("#AssessmentCentersCount").val() == '0' || $("#AssessmentCentersCount").val() == undefined) {
            $(".no-access-found").removeClass("d-none");
            $(".no-access-found").addClass("d-flex");
            $("#showMoreAssessmentCenters").css("display", "none");
        }
        else {
            $(".no-access-found").removeClass("d-flex");
            $(".no-access-found").addClass("d-none");
            if (currentPage * pageSize >= parseInt($('#AssessmentCentersCount').val()) || res == '') {
                $("#showMoreAssessmentCenters").css("display", "none");
                if (isShowAll) {
                    $("#showAllCenters").css("display", "none");
                    isShowAll = false;
                }

            }
            else {
                $("#showMoreAssessmentCenters").css("display", "inline-flex");
            }
        }

        var domUpdateEnd = performance.now();
        damageAssessmentCentersPerformance.logPerformance('FetchCenters_DOMUpdate', domUpdateStart, domUpdateEnd, {centersRendered: $(res).find('[data-center-id]').length});

        if (damageAssessmentCentersPerformance.flowStartTime) {
            var flowTotalDuration = domUpdateEnd - damageAssessmentCentersPerformance.flowStartTime;
            console.log('DAC_FLOW_COMPLETE | TotalDuration: ' + flowTotalDuration.toFixed(2) + 'ms | ReqId: ' + damageAssessmentCentersPerformance.requestId);
        }

        currentPage++;

    }).catch(error => console.error("Error: ", error));

}
