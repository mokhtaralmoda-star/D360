$(document).ready(function () {
    var currentPage = 1;
    var pageSize = 30;
    var searchTitle = "";
    fetchNews();


    $(document).on('click', '#showMoreNews', function (e) {
        e.preventDefault();
        fetchNews();
    });

    $("#nameInput").on('keyup', function (e) {
        if (e.key === 'Enter' || e.keyCode === 13) {
            searchTitle = $('#nameInput').val();
            currentPage = 1;
            fetchNews();
        }
    });

    $('#searchNewsContent').on('click', function () {
        searchTitle = $('#nameInput').val();
        currentPage = 1;
        fetchNews();
    });

    function fetchNews() {
        const loader = document.getElementById("loader");
       
        searchTitle = $('#nameInput').val();
        var currentLanguage = $("#currentLanguage").val();

        fetch(`/umbraco/surface/News/GetNewsRecords?searchTitle=${searchTitle}&pageSize=${pageSize}&page=${currentPage}&culture=${currentLanguage}`).then(response => {
            if (!response.ok) {
                throw new Error("Failed fetching News");
            }
            return response.text();
        }).then(function (res) {
            if (currentPage === 1) {
                document.getElementById('newsRecords').innerHTML = res;
            }
            else {
                $('#newsRecords').append(res);
            }
            if ($('#totalNewsCount').val() == undefined) {
                $("#showMoreNews").css("display", "none");
                $("#newsList").css("display", "none");
                $("#newsNotFound").css("display", "block");
            }
            else {
                $("#newsNotFound").css("display", "none");
                if (currentPage * pageSize >= parseInt($('#totalNewsCount').val()) || res == '') {
                    $("#showMoreNews").css("display", "none");

                }
                else {
                    $("#showMoreNews").css("display", "block");
                }
            }

            currentPage++;

        }).catch(error => console.error("Error: ", error))
            .finally(() => {
                loader.style.display = "none";
            });
    }
});

