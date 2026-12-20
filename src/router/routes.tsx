import { lazy, Suspense } from 'react'
import { Navigate, RouteObject } from 'react-router-dom'
import { Route } from '@/sections/Route.enum'
import { Layout } from '@/sections/layout/Layout'
import { ErrorPage } from '@/sections/error-page/ErrorPage'
import { AppLoader } from '@/sections/shared/layout/app-loader/AppLoader'
import { AuthCallback } from '@/sections/auth-callback/AuthCallback'
import { SessionProvider } from '@/sections/session/SessionProvider'
import { GuestbookSkeleton } from '@/sections/guestbooks/GuestbookSkeleton'
import { ProtectedRoute } from './ProtectedRoute'

const Homepage = lazy(() =>
  import('../sections/homepage/HomepageFactory').then(({ HomepageFactory }) => ({
    default: () => HomepageFactory.create()
  }))
)

const CollectionPage = lazy(() =>
  import('../sections/collection/CollectionFactory').then(({ CollectionFactory }) => ({
    default: () => CollectionFactory.create()
  }))
)

const DatasetPage = lazy(() =>
  import('../sections/dataset/DatasetFactory').then(({ DatasetFactory }) => ({
    default: () => DatasetFactory.create()
  }))
)

const FilePage = lazy(() =>
  import('../sections/file/FileFactory').then(({ FileFactory }) => ({
    default: () => FileFactory.create()
  }))
)

const CreateCollectionPage = lazy(() =>
  import('../sections/create-collection/CreateCollectionFactory').then(
    ({ CreateCollectionFactory }) => ({
      default: () => CreateCollectionFactory.create()
    })
  )
)

const EditCollectionPage = lazy(() =>
  import('../sections/edit-collection/EditCollectionFactory').then(({ EditCollectionFactory }) => ({
    default: () => EditCollectionFactory.create()
  }))
)

const CreateDatasetPage = lazy(() =>
  import('../sections/create-dataset/CreateDatasetFactory').then(({ CreateDatasetFactory }) => ({
    default: () => CreateDatasetFactory.create()
  }))
)

const UploadDatasetFilesPage = lazy(() =>
  import('../sections/upload-dataset-files/UploadDatasetFilesFactory').then(
    ({ UploadDatasetFilesFactory }) => ({
      default: () => UploadDatasetFilesFactory.create()
    })
  )
)

const EditDatasetMetadataPage = lazy(() =>
  import('../sections/edit-dataset-metadata/EditDatasetMetadataFactory').then(
    ({ EditDatasetMetadataFactory }) => ({
      default: () => EditDatasetMetadataFactory.create()
    })
  )
)

const EditDatasetTermsPage = lazy(() =>
  import('../sections/edit-dataset-terms/EditDatasetTermsFactory').then(
    ({ EditDatasetTermsFactory }) => ({
      default: () => EditDatasetTermsFactory.create()
    })
  )
)
const DatasetThumbnailsAndWidgetsPage = lazy(() =>
  import('../sections/dataset-thumbnails-and-widgets/DatasetThumbnailsAndWidgetsFactory').then(
    ({ DatasetThumbnailsAndWidgetsFactory }) => ({
      default: () => DatasetThumbnailsAndWidgetsFactory.create()
    })
  )
)

const AccountPage = lazy(() =>
  import('../sections/account/AccountFactory').then(({ AccountFactory }) => ({
    default: () => AccountFactory.create()
  }))
)

const EditFeaturedItems = lazy(() =>
  import('../sections/edit-collection-featured-items/EditFeaturedItemsFactory').then(
    ({ EditFeaturedItemsFactory }) => ({
      default: () => EditFeaturedItemsFactory.create()
    })
  )
)

const DatasetTemplatesPage = lazy(() =>
  import('../sections/templates/DatasetTemplatesFactory').then(({ DatasetTemplatesFactory }) => ({
    default: () => DatasetTemplatesFactory.create()
  }))
)

const CreateTemplatePage = lazy(() =>
  import('../sections/templates/create-template/CreateTemplateFactory').then(
    ({ CreateTemplateFactory }) => ({
      default: () => CreateTemplateFactory.create()
    })
  )
)

const EditDatasetTemplatePage = lazy(() =>
  import('../sections/templates/edit-template/EditTemplateFactory').then(
    ({ EditTemplateFactory }) => ({
      default: () => EditTemplateFactory.create()
    })
  )
)

const ReplaceFile = lazy(() =>
  import('../sections/replace-file/ReplaceFileFactory').then(({ ReplaceFileFactory }) => ({
    default: () => ReplaceFileFactory.create()
  }))
)

const EditFileMetadata = lazy(() =>
  import('../sections/edit-file-metadata/EditFileMetadataFactory').then(
    ({ EditFileMetadataFactory }) => ({
      default: () => EditFileMetadataFactory.create()
    })
  )
)

const FeaturedItemPage = lazy(() =>
  import('../sections/featured-item/FeaturedItemFactory').then(({ FeaturedItemFactory }) => ({
    default: () => FeaturedItemFactory.create()
  }))
)

const GuestbooksPage = lazy(() =>
  import('../sections/guestbooks/GuestbooksFactory').then(({ GuestbooksFactory }) => ({
    default: () => GuestbooksFactory.create()
  }))
)

const CreateGuestbookPage = lazy(() =>
  import('../sections/guestbooks/create-guestbooks/CreateGuestbookFactory').then(
    ({ CreateGuestbookFactory }) => ({
      default: () => CreateGuestbookFactory.create()
    })
  )
)

const EditGuestbookPage = lazy(() =>
  import('../sections/guestbooks/edit-guestbook/EditGuestbookFactory').then(
    ({ EditGuestbookFactory }) => ({
      default: () => EditGuestbookFactory.create()
    })
  )
)

const GuestbookResponsesPage = lazy(() =>
  import('../sections/guestbooks/view-responses/GuestbookResponsesFactory').then(
    ({ GuestbookResponsesFactory }) => ({
      default: () => GuestbookResponsesFactory.create()
    })
  )
)

const NotFoundPage = lazy(() =>
  import('../sections/not-found-page/NotFoundPageFactory').then(({ NotFoundPageFactory }) => ({
    default: () => NotFoundPageFactory.create()
  }))
)

const SignUpPage = lazy(() =>
  import('../sections/sign-up/SignUpFactory').then(({ SignUpFactory }) => ({
    default: () => SignUpFactory.create()
  }))
)

const AdvancedSearchPage = lazy(() =>
  import('../sections/advanced-search/AdvancedSearchFactory').then(({ AdvancedSearchFactory }) => ({
    default: () => AdvancedSearchFactory.create()
  }))
)

export const routes: RouteObject[] = [
  {
    element: <SessionProvider />,
    children: [
      {
        path: '/',
        element: <Layout />,
        errorElement: <ErrorPage fullViewport />,
        children: [
          {
            path: Route.HOME,
            element: (
              <Suspense fallback={<AppLoader />}>
                <Homepage />
              </Suspense>
            ),
            errorElement: <ErrorPage />
          },
          {
            path: Route.COLLECTIONS_BASE,
            element: (
              <Suspense fallback={<AppLoader />}>
                <CollectionPage />
              </Suspense>
            ),
            errorElement: <ErrorPage />
          },
          {
            path: Route.COLLECTIONS,
            element: (
              <Suspense fallback={<AppLoader />}>
                <CollectionPage />
              </Suspense>
            ),
            errorElement: <ErrorPage />
          },
          {
            path: Route.DATASETS,
            element: (
              <Suspense fallback={<AppLoader />}>
                <DatasetPage />
              </Suspense>
            ),
            errorElement: <ErrorPage />
          },
          {
            path: Route.FILES,
            element: (
              <Suspense fallback={<AppLoader />}>
                <FilePage />
              </Suspense>
            ),
            errorElement: <ErrorPage />
          },
          {
            path: Route.FEATURED_ITEM,
            element: (
              <Suspense fallback={<AppLoader />}>
                <FeaturedItemPage />
              </Suspense>
            ),
            errorElement: <ErrorPage />
          },
          {
            path: Route.ADVANCED_SEARCH,
            element: (
              <Suspense fallback={<AppLoader />}>
                <AdvancedSearchPage />
              </Suspense>
            ),
            errorElement: <ErrorPage />
          },
          {
            path: Route.AUTH_CALLBACK,
            element: <AuthCallback />
          },
          {
            path: Route.SIGN_UP,
            element: (
              <Suspense fallback={<AppLoader />}>
                <SignUpPage />
              </Suspense>
            ),
            errorElement: <ErrorPage />
          },
          // 🔐 Protected routes are only accessible to authenticated users
          {
            element: <ProtectedRoute />,
            children: [
              {
                path: Route.CREATE_COLLECTION,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <CreateCollectionPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.EDIT_COLLECTION,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <EditCollectionPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.CREATE_DATASET,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <CreateDatasetPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.UPLOAD_DATASET_FILES,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <UploadDatasetFilesPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.EDIT_DATASET_METADATA,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <EditDatasetMetadataPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.EDIT_DATASET_TERMS,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <EditDatasetTermsPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.EDIT_DATASET_THUMBNAILS_AND_WIDGETS,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <DatasetThumbnailsAndWidgetsPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.ACCOUNT,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <AccountPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.EDIT_FEATURED_ITEMS,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <EditFeaturedItems />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.GUESTBOOKS,
                element: (
                  <Suspense fallback={<GuestbookSkeleton />}>
                    <GuestbooksPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.COLLECTION_TEMPLATES,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <DatasetTemplatesPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.GUESTBOOKS_CREATE,
                element: (
                  <Suspense fallback={<GuestbookSkeleton />}>
                    <CreateGuestbookPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.GUESTBOOKS_EDIT,
                element: (
                  <Suspense fallback={<GuestbookSkeleton />}>
                    <EditGuestbookPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.GUESTBOOKS_RESPONSES,
                element: (
                  <Suspense fallback={<GuestbookSkeleton />}>
                    <GuestbookResponsesPage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.TEMPLATES_CREATE,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <CreateTemplatePage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.TEMPLATES_EDIT,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <EditDatasetTemplatePage />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.EDIT_FILE_METADATA,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <EditFileMetadata />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              },
              {
                path: Route.FILES_REPLACE,
                element: (
                  <Suspense fallback={<AppLoader />}>
                    <ReplaceFile />
                  </Suspense>
                ),
                errorElement: <ErrorPage />
              }
            ]
          }
        ]
      },
      // 🕵️‍♂️ Not found page, if the path doesn't match any route we redirect to not found page.
      {
        path: Route.NOT_FOUND_PAGE,
        element: <NotFoundPage />
      },
      {
        path: '*',
        element: <Navigate to={Route.NOT_FOUND_PAGE} replace />
      }
    ]
  }
]
