$(function() 
{
    // Анимация
    var ANIMATION_EFFECT   = 'slide';
    var ANIMATION_DURATION = 1000;
    var ANIMATION_OPTIONS  = {};

    // Состояние галереи
    var storage = 
    {
        all: [],
        view: [],
        idImage: 0,
        sliderOffset: 0
    };

    // Поля для элементов
    var $progress     = $('#gallery-progress');
    var $progressText = $('#gallery-progress-text');
    var $caption      = $('#gallery-caption');
    var $largeImg     = $('#gallery-large-img');
    var $track        = $('#slider-track');
    var $viewport     = $('.gallery-slider-viewport');


    // Смещение индекса по кругу
    function NextLargeImage(step)
    {
        storage.idImage += step;

        if (storage.idImage >= storage.view.length)
        {
            storage.idImage = 0;
        }
        else if (storage.idImage < 0)
        {
            storage.idImage = storage.view.length - 1;
        }
    }


    // Установка смещения слайдера
    function scrollSlider(offset)
    {
        var $thumbs = $track.children('.gallery-thumb');
        if (!$thumbs.length) return;

        var step = $thumbs.outerWidth(true);
        var maxOffset = Math.max(0, $thumbs.length * step - $viewport.width());

        if (offset < 0) offset = 0;
        if (offset > maxOffset) offset = maxOffset;

        storage.sliderOffset = offset;
        $track.css('transform', 'translateX(-' + offset + 'px)');
    }


    // Прокрутить слайдер на 2 миниатюры
    function moveSlider(direction)
    {
        var $thumbs = $track.children('.gallery-thumb');
        if (!$thumbs.length) return;

        var step = $thumbs.outerWidth(true);
        scrollSlider(storage.sliderOffset + direction * step * 2);
    }


    // Подкрутить слайдер к активной миниатюре
    function ensureThumbVisible(index)
    {
        var $thumbs = $track.children('.gallery-thumb');
        if (!$thumbs.length) return;

        var step = $thumbs.outerWidth(true);
        var viewportW = $viewport.width();
        var left = index * step;
        var right = left + step;

        if (left < storage.sliderOffset)
        {
            scrollSlider(left);
        }
        else if (right > storage.sliderOffset + viewportW)
        {
            scrollSlider(right - viewportW);
        }
    }


    // показать большое изображение
    function viewLargeImage(animate)
    {
        // эффект
        if (animate)
        {
            $largeImg.effect('slide', ANIMATION_OPTIONS, ANIMATION_DURATION);
        }

        var item = storage.view[storage.idImage];
        if (!item) return;

        $largeImg.show().attr({ src: item.file, alt: item.name });
        $largeImg.css({'width': '800', 'height': '600'});
        $caption.text(item.name + ' (' + (storage.idImage + 1) + ' из ' + storage.view.length + ')');

        // подсветить активную миниатюру
        $track.children('.gallery-thumb')
            .removeClass('is-active')
            .eq(storage.idImage).addClass('is-active');

        ensureThumbVisible(storage.idImage);
    }


    // Показать следующее/предыдущее
    function NextImage(step)
    {
        NextLargeImage(step);
        viewLargeImage(true);
    }


    // Отрисовка миниатюр
    function renderThumbnails()
    {
        $track.empty();

        storage.view.forEach(function(item, i)
        {
            //добавляем новые элементы
            var $thumb = $('<div class="gallery-thumb">')
                .attr('data-index', i)
                .append($('<img>').attr({ src: item.file, alt: item.name }))
                .append($('<span class="gallery-thumb__name">').text(item.name));

            // выбор картинко по карточке
            $thumb.on('click', function()
            {
                storage.idImage = i;
                viewLargeImage(true);
            });

            $track.append($thumb);
        });

        scrollSlider(0);
    }


    // кнопки слайдера
    function SliderButtons()
    {
        $('#slider-prev').on('click', function() { moveSlider(-1); });
        $('#slider-next').on('click', function() { moveSlider(1); });
    }


    // кнопки перелистывания
    function ButtonNext()
    {
        $('#gallery-prev').on('click', function() { NextImage(-1); });
        $('#gallery-next').on('click', function() { NextImage(1); });
    }


    // фильтрация по категории
    function applyFilter(cat)
    {
        if (cat === 'all')
        {
            storage.view = storage.all.slice();
        }
        else
        {
            storage.view = storage.all.filter(function(item)
            {
                return item.category === cat;
            });
        }

        storage.idImage = 0;
        renderThumbnails();

        if (storage.view.length)
        {
            viewLargeImage(false);
        }
        else
        {
            $largeImg.attr('src', '').hide();
            $caption.text('В этой категории пока нет фотографий');
        }
    }


    // Tabs
    function initTabs()
    {
        $('#gallery-tabs').tabs(
        {
            activate: function(event, ui)
            {
                var cat = $(ui.newPanel).data('category') || 'all';
                applyFilter(cat);
            }
        });
    }


    // Accordion
    function initAccordion()
    {
        $('#gallery-accordion').accordion(
        {
            collapsible: true,
            heightStyle: 'content',
            active: 0
        });
    }


    // Datepicker
    function initDatepicker()
    {
        $('#gallery-datepicker').datepicker(
        {
            dateFormat: 'dd.mm.yy',
            changeMonth: true,
            changeYear: true,
            showAnim: 'fadeIn',
            onSelect: function(dateText)
            {
                $caption.text('Выбранная дата съёмки: ' + dateText);
            }
        });
    }


    // Progressbar
    function initProgressbar()
    {
        $progress.progressbar({ value: 0 });
        $progressText.text('0%');

        var total = storage.all.length;
        if (!total)
        {
            $progress.progressbar('value', 100);
            $progressText.text('Нет изображений');
            return;
        }

        var loaded = 0;

        storage.all.forEach(function(item)
        {
            var pre = new Image();

            pre.onload = function()
            {
                loaded++;
                var percent = Math.round(loaded / total * 100);
                $progress.progressbar('value', percent);
                $progressText.text(percent === 100 ? 'Готово (100%)' : percent + '%');
            };

            pre.src = item.file;
        });
    }


    // toggleClass
    function initToggleClass()
    {
        $('#gallery-toggle-class').on('click', function()
        {
            $track.children('.gallery-thumb').toggleClass('gallery-thumb--alt', 400);
            $('.gallery-large').toggleClass('gallery-large--alt', 400);
        });
    }


    // Инициализация галереи
    function initGallery()
    {
        initProgressbar();
        initTabs();
        SliderButtons();
        ButtonNext();
        initAccordion();
        initDatepicker();
        initToggleClass();

        applyFilter('all');
    }


    // Загрузка json
    $.ajax(
    {
        url: 'gallery.json',
        dataType: 'json',
        cache: false,

        success: function(data)
        {
            storage.all = data.images || [];
            $('#gallery .section-title').text(data.gallery || 'Галерея');
            initGallery();
        }
    });
});